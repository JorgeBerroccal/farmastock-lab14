# ---------- Etapa 1: compilación ----------
# Angular 22 requiere Node 22.22 o superior, por eso se usa node:22-alpine
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build -- --configuration=production

# ---------- Etapa 2: servidor web ----------
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/farmastock/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
