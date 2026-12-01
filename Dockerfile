# 第一阶段：用 node 镜像做构建
FROM node:18-alpine as builder
WORKDIR /app
# 先复制依赖文件，利用Docker缓存加速
COPY package*.json ./
RUN npm install
# 复制全部代码并打包
COPY . .
RUN npm run build

# 第二阶段：用 nginx 做运行镜像，只保留打包后的静态文件
FROM nginx:alpine
# 把构建好的 dist 目录放到 nginx 发布目录
COPY --from=builder /app/dist /usr/share/nginx/html
# 暴露80端口
EXPOSE 80
