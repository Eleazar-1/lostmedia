# ---------- Etapa de construcción ----------
FROM node:20-alpine AS build
WORKDIR /app

# Instalamos dependencias (capa cacheable)
COPY package*.json ./
RUN npm install

# Compilamos la aplicación Angular
COPY . .
RUN npm run build

# ---------- Etapa de servidor ----------
FROM nginx:1.27-alpine

# Configuración de Nginx (SPA + proxy inverso a /api)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Artefactos compilados
COPY --from=build /app/dist/lostmedia-frontend/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
