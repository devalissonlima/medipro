# Stage 1: Build estático do Vite/React (variáveis VITE_* são embutidas em tempo de build)
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_ENV=production
ARG VITE_MEDIPRO_API_URL
ARG VITE_AUTH_API_URL
ARG VITE_AUTH_APP_CODE=medipro-api
ARG VITE_REALTIME_URL
ARG VITE_STORAGE_ENCRYPTION_KEY
ARG VITE_STORAGE_NAMESPACE=mp_sec_
ARG VITE_PAYLOAD_ENCRYPTION_KEY

ENV VITE_ENV=$VITE_ENV \
    VITE_MEDIPRO_API_URL=$VITE_MEDIPRO_API_URL \
    VITE_AUTH_API_URL=$VITE_AUTH_API_URL \
    VITE_AUTH_APP_CODE=$VITE_AUTH_APP_CODE \
    VITE_REALTIME_URL=$VITE_REALTIME_URL \
    VITE_STORAGE_ENCRYPTION_KEY=$VITE_STORAGE_ENCRYPTION_KEY \
    VITE_STORAGE_NAMESPACE=$VITE_STORAGE_NAMESPACE \
    VITE_PAYLOAD_ENCRYPTION_KEY=$VITE_PAYLOAD_ENCRYPTION_KEY

RUN npm run build

# Stage 2: Servidor Nginx estático SPA
FROM nginx:1.27-alpine AS final

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
