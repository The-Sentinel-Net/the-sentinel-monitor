# Stage 1: Build the Vite Application
FROM oven/bun:1 AS builder

WORKDIR /app

# Copy package files
COPY package.json bun.lock* ./

# Install dependencies (respecting lockfile)
RUN bun install --frozen-lockfile

# Copy project source
COPY . .

# Generate Prisma Client (required for types/build)
RUN bunx prisma generate

# Build the project
RUN bun run build

# Stage 2: Serve the application with Nginx
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Replace default Nginx configuration to enable SPA routing
RUN echo 'server { \
    listen       80; \
    listen  [::]:80; \
    server_name  localhost; \
    location / { \
        root   /usr/share/nginx/html; \
        index  index.html index.htm; \
        try_files $uri $uri/ /index.html; \
    } \
    error_page   500 502 503 504  /50x.html; \
    location = /50x.html { \
        root   /usr/share/nginx/html; \
    } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
