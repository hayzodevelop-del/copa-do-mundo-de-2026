# Stage 1: Build the client assets and bundle server entrypoint
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency configs
COPY package*.json ./

# Install dependencies including devDependencies (for vite/esbuild compilation)
RUN npm ci

# Copy full code workspace
COPY . .

# Run compilation
# Compiles React static builds and esbuild compiles server.ts to dist/server.cjs
RUN npm run build

# Stage 2: Serve the compiled application
FROM node:22-alpine

WORKDIR /app

# Copy dependency configuration and install only production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy compiled binaries from builder stage
COPY --from=builder /app/dist ./dist

# Create empty .env file if none exists to avoid missing variables warnings
RUN touch .env

# Expose port 3000 as required by the infrastructure
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Fire up the bundled full-stack engine!
CMD ["node", "dist/server.cjs"]
