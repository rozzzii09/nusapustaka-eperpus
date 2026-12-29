FROM node:20-alpine

WORKDIR /app

# Install production dependencies saja
COPY package*.json ./
RUN npm ci --omit=dev

# Salin source code aplikasi
COPY server.js ./
COPY config/ ./config/
COPY routes/ ./routes/
COPY database/ ./database/
COPY public/ ./public/

RUN mkdir -p public/uploads/covers

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
