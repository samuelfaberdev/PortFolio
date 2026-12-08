FROM node:22-alpine AS base

# Step 1. Rebuild the source code only when needed
FROM base AS builder

WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
# Omit --production flag for TypeScript devDependencies
RUN npm install

COPY app ./app
COPY public ./public
COPY @types ./@types
# Langues : configuration, textes de l'interface et détection de la langue
COPY i18n ./i18n
COPY messages ./messages
COPY middleware.ts .
COPY next.config.mjs .
COPY tsconfig.json .
COPY tailwind.config.ts .
COPY postcss.config.mjs .

# Les secrets (RESEND_*, ALTCHA_SECRET) ne sont PAS fournis au build : ils ne
# sont lus qu'à l'exécution, et Docker Compose les injecte au démarrage du
# conteneur. Ils n'apparaissent donc ni dans les couches ni dans les
# métadonnées de l'image.
# Statistiques Umami (facultatif) : valeurs PUBLIQUES, intégrées au code
# envoyé au navigateur au moment du build (préfixe NEXT_PUBLIC_)
ARG NEXT_PUBLIC_UMAMI_URL
ENV NEXT_PUBLIC_UMAMI_URL=${NEXT_PUBLIC_UMAMI_URL}
ARG NEXT_PUBLIC_UMAMI_WEBSITE_ID
ENV NEXT_PUBLIC_UMAMI_WEBSITE_ID=${NEXT_PUBLIC_UMAMI_WEBSITE_ID}

# Next.js collects completely anonymous telemetry data about general usage. Learn more here: https://nextjs.org/telemetry
# Uncomment the following line to disable telemetry at build time
# ENV NEXT_TELEMETRY_DISABLED 1

# Build Next.js based on the preferred package manager
RUN npm run build

# Note: It is not necessary to add an intermediate step that does a full copy of `node_modules` here

# Step 2. Production image, copy all the files and run next
FROM base AS runner

WORKDIR /app

# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Dossier du compteur de l'easter egg (monté en volume par Compose)
RUN mkdir -p /app/data && chown nextjs:nodejs /app/data
ENV DATA_DIR=/app/data

USER nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# RESEND_EMAIL, RESEND_API_KEY et ALTCHA_SECRET sont fournis au démarrage par
# Docker Compose (section environment de compose.prod.yml).

# Uncomment the following line to disable telemetry at run time
# ENV NEXT_TELEMETRY_DISABLED 1

# Écoute sur toutes les interfaces du conteneur. Indispensable avec le
# middleware de langue : sinon Docker impose le nom du conteneur et les
# réécritures internes (/ → /fr) échouent.
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Note: Don't expose ports here, Compose will handle that for us

CMD ["node", "server.js"]