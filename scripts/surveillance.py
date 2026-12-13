#!/usr/bin/env python3
"""Vérifie que les sites et API listés dans surveillance/sites.json répondent.

Chaque sonde en échec est retentée une fois après une courte pause, pour
éviter les fausses alertes (micro-coupure, redémarrage en cours).

Écrit un rapport Markdown et un fichier JSON des sondes en échec, utilisés
par le workflow .github/workflows/surveillance.yml. Code de sortie : 0 si
tout répond, 1 sinon.
"""

import argparse
import json
import os
import socket
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

TIMEOUT = 20  # secondes par requête
RETRY_DELAY = int(os.environ.get("SURVEILLANCE_RETRY_DELAY", "20"))  # secondes avant la seconde tentative
USER_AGENT = "samuelfaber.dev-surveillance (+https://github.com/samuelfaberdev/PortFolio)"
# Service qui renvoie l'IP publique de la machine qui exécute les sondes
IP_SERVICE = "https://checkip.amazonaws.com"


def describe_error(error: Exception) -> str:
    """Message lisible pour une erreur réseau (sans chevrons, qui seraient
    pris pour une balise HTML dans le rapport Markdown)."""
    reason = getattr(error, "reason", error)  # URLError enveloppe la vraie cause
    if isinstance(reason, (TimeoutError, socket.timeout)):
        phase = "connexion" if isinstance(error, urllib.error.URLError) else "réponse"
        return f"délai de {phase} dépassé ({TIMEOUT} s)"
    if isinstance(reason, str):
        return f"injoignable ({reason or 'sans détail'})"
    return f"injoignable ({type(reason).__name__}: {reason})"


def resolve(url: str) -> str:
    """Adresse IP visée par une sonde (« ? » si le DNS ne répond pas)."""
    try:
        return socket.getaddrinfo(urlparse(url).hostname, 443, type=socket.SOCK_STREAM)[0][4][0]
    except OSError:
        return "?"


def runner_ip() -> str:
    try:
        with urllib.request.urlopen(IP_SERVICE, timeout=5) as response:
            return response.read(100).decode().strip()
    except (OSError, ValueError):  # réseau, délai, réponse illisible
        return "inconnue"


def probe(check: dict) -> tuple[bool, str, float]:
    """Une requête : (succès, détail, durée en secondes)."""
    body = check.get("body")
    request = urllib.request.Request(
        check["url"],
        method=check.get("method", "GET"),
        data=body.encode() if body else None,
        headers={"User-Agent": USER_AGENT, **check.get("headers", {})},
    )
    expected_status = check.get("status", 200)
    expected_text = check.get("contains")
    start = time.monotonic()
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            status, text = response.status, response.read(200_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as error:  # 4xx / 5xx
        status, text = error.code, error.read(2_000).decode("utf-8", "replace")
    except Exception as error:  # DNS, délai dépassé, TLS…
        return False, describe_error(error), time.monotonic() - start
    duration = time.monotonic() - start

    if status != expected_status:
        return False, f"code {status} au lieu de {expected_status}", duration
    if expected_text and expected_text not in text:
        return False, f"réponse {status} sans le texte attendu « {expected_text} »", duration
    return True, f"{status}", duration


def run(check: dict) -> dict:
    ok, detail, duration = probe(check)
    if not ok:
        time.sleep(RETRY_DELAY)
        ok, detail, duration = probe(check)
    return {
        "name": check["name"],
        "url": check["url"],
        "ip": resolve(check["url"]),
        "ok": ok,
        "detail": detail,
        "ms": round(duration * 1000),
    }


def diagnosis(results: list[dict], source_ip: str) -> str:
    """Si toutes les sondes vers une même IP échouent alors que les autres
    répondent, la panne vient soit du serveur, soit du chemin réseau entre la
    machine de GitHub et ce serveur (pare-feu, filtrage d'IP)."""
    by_ip: dict[str, list[dict]] = {}
    for r in results:
        by_ip.setdefault(r["ip"], []).append(r)
    notes = []
    for ip, group in by_ip.items():
        others_ok = any(r["ok"] for r in results if r["ip"] != ip)
        if ip != "?" and len(group) > 1 and others_ok and not any(r["ok"] for r in group):
            notes.append(
                f"⚠️ Les {len(group)} sondes vers {ip} échouent toutes, les autres répondent : "
                f"serveur hors ligne ou connexion bloquée depuis l'IP {source_ip} de la machine de GitHub."
            )
    return "\n\n".join(notes)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default="surveillance/sites.json")
    parser.add_argument("--markdown", default="rapport.md")
    parser.add_argument("--failures", default="echecs.json")
    args = parser.parse_args()

    checks = json.loads(Path(args.config).read_text(encoding="utf-8"))["checks"]
    source_ip = runner_ip()
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(run, checks))

    failures = [r for r in results if not r["ok"]]
    lines = [
        "| | Sonde | Résultat | Temps | IP |",
        "|---|---|---|---|---|",
        *(
            f"| {'✅' if r['ok'] else '❌'} | [{r['name']}]({r['url']}) | {r['detail']} | {r['ms']} ms | {r['ip']} |"
            for r in results
        ),
    ]
    summary = (
        f"**{len(failures)} sonde(s) en échec sur {len(results)}.**"
        if failures
        else f"**Les {len(results)} sondes répondent.**"
    )
    note = diagnosis(results, source_ip)
    header = summary + (f"\n\n{note}" if note else "") + f"\n\nSondes lancées depuis l'IP {source_ip}."
    Path(args.markdown).write_text(header + "\n\n" + "\n".join(lines) + "\n", encoding="utf-8")
    Path(args.failures).write_text(json.dumps(failures, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Sondes lancées depuis l'IP {source_ip}")
    for r in results:
        print(f"{'✅' if r['ok'] else '❌'} {r['name']} : {r['detail']} ({r['ms']} ms, {r['ip']})")
    if note:
        print(note)
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
