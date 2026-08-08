FROM node:lts-alpine
WORKDIR /app
COPY api/ ./api/
COPY package.json ./
EXPOSE 3100
CMD ["node", "api/server.js"]
