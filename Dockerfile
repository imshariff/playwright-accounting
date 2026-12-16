# Keep the project's Node 24 runtime and the browsers for the exact Playwright version.
FROM node:24-bookworm-slim AS node24
FROM mcr.microsoft.com/playwright:v1.65.1-noble
COPY --from=node24 /usr/local/ /opt/node24/
ENV PATH="/opt/node24/bin:${PATH}" CI=true
WORKDIR /app
COPY package.json package-lock.json ./
RUN node -e "if (process.versions.node.split('.')[0] !== '24') process.exit(1)" \
    && npm ci --include=dev
COPY . .
CMD ["npm", "run", "test:smoke"]
