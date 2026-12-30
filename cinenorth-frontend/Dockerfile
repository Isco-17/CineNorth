FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api/v1
ARG VITE_GA4_ID=
ARG VITE_SITE_NAME=CineNorth
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_GA4_ID=$VITE_GA4_ID
ENV VITE_SITE_NAME=$VITE_SITE_NAME
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
