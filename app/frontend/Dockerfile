FROM node:22-alpine AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY public ./public
COPY src ./src
COPY index.html vite.config.js ./
ARG VITE_API_URL=/api
RUN npm run build

FROM nginx:alpine
ENV BACKEND_HOST=backend
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /src/dist /usr/share/nginx/html
