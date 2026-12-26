# Touch Grass: production image.
#
# Builds the React front end, then runs the Express + WebSocket server with tsx
# (the server is TypeScript and is run directly, there is no separate compile step).
#
# Build:  docker build -t touch-grass .
# Run:    docker run -p 3000:3000 -e ADMIN_PASSWORD=choose-a-password touch-grass
#
# Games live in memory, so run exactly ONE container of this image.

FROM node:22-slim

# Production mode makes the server serve the built files in /app/dist.
ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

# Coolify checks a new container by running curl inside it. The slim base image has no curl,
# so without this line every deployment is marked unhealthy and the old version stays live.
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Install every dependency first (the front end build needs the dev tools).
# Copying only the package files first lets Docker reuse this slow step
# whenever the dependencies have not changed.
COPY package.json ./
RUN NODE_ENV=development npm install --no-audit --no-fund

# Copy the source and build the front end into /app/dist.
COPY . .
RUN npm run build

# Remove packages that are only listed as dev dependencies, and hand the files to
# the unprivileged "node" user that ships with the base image.
RUN npm prune --omit=dev && chown -R node:node /app
USER node

EXPOSE 3000

# Reports healthy once the server answers /api/health on the configured port.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Run tsx directly (not through npm) so stop signals reach the server.
CMD ["node_modules/.bin/tsx", "server.ts"]
