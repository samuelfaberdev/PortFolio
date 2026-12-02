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
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

TIMEOUT = 20  # secondes par requête
RETRY_DELAY = int(os.environ.get("SURVEILLANCE_RETRY_DELAY", "20"))  # secondes avant la seconde tentative
USER_AGENT = "samuelfaber.dev-surveillance (+https://github.com/samuelfaberdev/PortFolio)"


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
        return False, f"injoignable ({type(error).__name__}: {error})", time.monotonic() - start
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
    return {"name": check["name"], "url": check["url"], "ok": ok, "detail": detail, "ms": round(duration * 1000)}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default="surveillance/sites.json")
    parser.add_argument("--markdown", default="rapport.md")
    parser.add_argument("--failures", default="echecs.json")
    args = parser.parse_args()

    checks = json.loads(Path(args.config).read_text(encoding="utf-8"))["checks"]
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(run, checks))

    failures = [r for r in results if not r["ok"]]
    lines = [
        "| | Sonde | Résultat | Temps |",
        "|---|---|---|---|",
        *(
            f"| {'✅' if r['ok'] else '❌'} | [{r['name']}]({r['url']}) | {r['detail']} | {r['ms']} ms |"
            for r in results
        ),
    ]
    summary = (
        f"**{len(failures)} sonde(s) en échec sur {len(results)}.**"
        if failures
        else f"**Les {len(results)} sondes répondent.**"
    )
    Path(args.markdown).write_text(summary + "\n\n" + "\n".join(lines) + "\n", encoding="utf-8")
    Path(args.failures).write_text(json.dumps(failures, ensure_ascii=False, indent=2), encoding="utf-8")

    for r in results:
        print(f"{'✅' if r['ok'] else '❌'} {r['name']} : {r['detail']} ({r['ms']} ms)")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
