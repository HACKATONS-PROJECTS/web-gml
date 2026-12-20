FROM node:22-alpine AS builder
WORKDIR /app

RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ARG NEXT_PUBLIC_API_URL=https://api-ascom.savkora.com
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN pnpm build

# ---------- run ----------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3078

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Fichiers nécessaires au serveur standalone. Pas de dossier `public/` dans
# ce projet (aucune ressource statique à servir telle quelle) — si un jour il
# apparaît, il faudra le copier ici aussi (--chown=nextjs:nodejs /app/public).
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3078
CMD ["node", "server.js"]