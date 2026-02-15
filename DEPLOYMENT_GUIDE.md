# TYUGIFTS.COM 部署指南

## 📋 部署前准备

### 1. 确认项目信息
- **项目路径**：`/workspace/projects`
- **运行端口**：5000
- **技术栈**：Next.js 16 + React 19 + TypeScript 5
- **构建命令**：`coze build`
- **启动命令**：`coze start`

### 2. 检查项目是否可构建
```bash
cd /workspace/projects
coze build
```

---

## 🌐 方案一：Vercel 部署（推荐 ⭐⭐⭐⭐⭐）

### 优势
- ✅ 官方支持 Next.js，零配置部署
- ✅ 免费 SSL 证书
- ✅ 全球 CDN 加速
- ✅ 自动 CI/CD
- ✅ Git 集成

### 步骤

#### 1. 安装 Vercel CLI
```bash
npm install -g vercel
```

#### 2. 登录 Vercel
```bash
vercel login
```

#### 3. 部署项目
```bash
cd /workspace/projects
vercel
```

按照提示操作：
- Link to existing project? `No`
- Project name? `tyugifts`
- Build command? `coze build`（或 `npm run build`）
- Start command? `coze start`（或 `npm run start`）
- Output Directory? `.next`

#### 4. 生产环境部署
```bash
vercel --prod
```

#### 5. 配置自定义域名
在 Vercel Dashboard 中：
1. 进入项目设置
2. 点击 "Domains"
3. 添加 `tyugifts.com`
4. 按照提示配置 DNS

### DNS 配置（Vercel）
```
类型：CNAME
名称：@（或 @）
值：cname.vercel-dns.com
TTL：自动
```

---

## ☁️ 方案二：Netlify 部署（推荐 ⭐⭐⭐⭐）

### 优势
- ✅ 免费额度大
- ✅ 自动 HTTPS
- ✅ 表单处理
- ✅ 简单易用

### 步骤

#### 1. 安装 Netlify CLI
```bash
npm install -g netlify-cli
```

#### 2. 登录 Netlify
```bash
netlify login
```

#### 3. 初始化项目
```bash
netlify init
```

#### 4. 构建并部署
```bash
netlify deploy --prod
```

#### 5. 配置域名
在 Netlify Dashboard 中添加 `tyugifts.com`

### DNS 配置（Netlify）
```
类型：CNAME
名称：@
值：your-site.netlify.app
TTL：自动
```

---

## 🚀 方案三：自己的服务器（推荐 ⭐⭐⭐⭐）

### 优势
- ✅ 完全控制
- ✅ 可定制性高
- ✅ 长期成本更低
- ✅ 数据隐私性好

### 步骤

#### 1. 服务器准备
**推荐配置**：
- CPU：2 核以上
- 内存：4GB 以上
- 磁盘：40GB 以上
- 系统：Ubuntu 22.04 LTS

#### 2. 安装 Node.js
```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node -v
npm -v
```

#### 3. 安装 pnpm
```bash
npm install -g pnpm
```

#### 4. 上传项目代码
```bash
# 方式 1：Git
git clone your-repo
cd tyugifts

# 方式 2：SCP
scp -r /workspace/projects/* user@server:/var/www/tyugifts/

# 方式 3：使用代码包
scp /tmp/tyu-custom-gifts-tracking.tar.gz user@server:/var/www/
ssh user@server
cd /var/www/
tar -xzf tyu-custom-gifts-tracking.tar.gz
mv projects tyugifts
```

#### 5. 安装依赖
```bash
cd /var/www/tyugifts
pnpm install
```

#### 6. 构建项目
```bash
pnpm run build
# 或
coze build
```

#### 7. 配置 PM2（进程管理）
```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start npm --name "tyugifts" -- start

# 保存 PM2 配置
pm2 save

# 设置开机自启
pm2 startup
```

#### 8. 配置 Nginx
```bash
sudo apt-get install nginx
```

创建 Nginx 配置文件：
```bash
sudo nano /etc/nginx/sites-available/tyugifts
```

添加以下内容：
```nginx
server {
    listen 80;
    server_name tyugifts.com www.tyugifts.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

启用配置：
```bash
sudo ln -s /etc/nginx/sites-available/tyugifts /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 9. 配置 SSL 证书（Let's Encrypt）
```bash
# 安装 Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d tyugifts.com -d www.tyugifts.com

# 自动续期
sudo certbot renew --dry-run
```

#### 10. 配置 DNS
在您的域名提供商（如阿里云、腾讯云、GoDaddy）中：

```
类型：A
名称：@
值：您的服务器 IP 地址
TTL：600

类型：A
名称：www
值：您的服务器 IP 地址
TTL：600
```

---

## 🐳 方案四：Docker 容器化部署（推荐 ⭐⭐⭐⭐⭐）

### 优势
- ✅ 环境隔离
- ✅ 易于迁移
- ✅ 一键部署
- ✅ 可扩展性强

### 步骤

#### 1. 创建 Dockerfile
在项目根目录创建 `Dockerfile`：

```dockerfile
# 使用官方 Node.js 镜像
FROM node:24-slim

# 设置工作目录
WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制 package 文件
COPY package.json pnpm-lock.yaml* ./

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制项目文件
COPY . .

# 构建应用
RUN pnpm run build

# 暴露端口
EXPOSE 5000

# 启动应用
CMD ["pnpm", "start"]
```

#### 2. 创建 docker-compose.yml
在项目根目录创建 `docker-compose.yml`：

```yaml
version: '3.8'

services:
  app:
    build: .
    container_name: tyugifts
    ports:
      - "5000:5000"
    restart: unless-stopped
    environment:
      - NODE_ENV=production
      - PORT=5000
    networks:
      - tyugifts-network

  nginx:
    image: nginx:alpine
    container_name: tyugifts-nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped
    networks:
      - tyugifts-network

networks:
  tyugifts-network:
    driver: bridge
```

#### 3. 创建 Nginx 配置
创建 `nginx.conf`：

```nginx
events {
    worker_connections 1024;
}

http {
    upstream tyugifts {
        server app:5000;
    }

    server {
        listen 80;
        server_name tyugifts.com www.tyugifts.com;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name tyugifts.com www.tyugifts.com;

        ssl_certificate /etc/nginx/ssl/fullchain.pem;
        ssl_certificate_key /etc/nginx/ssl/privkey.pem;

        location / {
            proxy_pass http://tyugifts;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
}
```

#### 4. 构建和运行
```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

#### 5. 配置 SSL 证书
```bash
# 创建 SSL 目录
mkdir -p ssl

# 生成自签名证书（测试用）
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ssl/privkey.pem \
  -out ssl/fullchain.pem

# 或使用 Let's Encrypt（生产环境）
sudo apt-get install certbot
sudo certbot certonly --standalone -d tyugifts.com
sudo cp /etc/letsencrypt/live/tyugifts.com/fullchain.pem ssl/
sudo cp /etc/letsencrypt/live/tyugifts.com/privkey.pem ssl/
```

---

## 🔄 CI/CD 自动化部署

### GitHub Actions 配置
在 `.github/workflows/deploy.yml` 创建：

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '24'
    
    - name: Install pnpm
      uses: pnpm/action-setup@v2
      with:
        version: 8
    
    - name: Install dependencies
      run: pnpm install
    
    - name: Build
      run: pnpm run build
    
    - name: Deploy to Vercel
      uses: amondnet/vercel-action@v20
      with:
        vercel-token: ${{ secrets.VERCEL_TOKEN }}
        vercel-org-id: ${{ secrets.ORG_ID }}
        vercel-project-id: ${{ secrets.PROJECT_ID }}
        vercel-args: '--prod'
```

---

## 📊 部署方案对比

| 方案 | 难度 | 成本 | 性能 | 控制力 | 推荐指数 |
|------|------|------|------|--------|----------|
| Vercel | ⭐ | 中 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Netlify | ⭐ | 低 | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| 自己的服务器 | ⭐⭐⭐ | 低 | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Docker | ⭐⭐⭐⭐ | 低 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

---

## 🎯 我的推荐

### 快速上线（1小时内）
**选择 Vercel**
- 零配置，一键部署
- 免费 SSL 和 CDN
- 适合测试和小规模项目

### 长期运营（推荐）
**选择 Docker + 自己的服务器**
- 完全控制
- 成本可控
- 适合业务扩展

### 折中方案
**选择 Netlify**
- 简单易用
- 功能丰富
- 适合快速迭代

---

## 🔧 部署后检查清单

### 功能测试
- [ ] 访问 https://tyugifts.com 正常显示
- [ ] 客户查询端功能正常
- [ ] 管理员后台功能正常
- [ ] Excel 上传功能正常
- [ ] 追踪链接生成正常

### 性能测试
- [ ] 页面加载速度 < 3秒
- [ ] 移动端适配正常
- [ ] HTTPS 证书有效

### 安全测试
- [ ] 没有 XSS 漏洞
- [ ] 没有 CSRF 漏洞
- [ ] 内容安全策略（CSP）配置

### 监控配置
- [ ] 错误日志监控
- [ ] 性能监控
- [ ] Uptime 监控

---

## 📞 常见问题

### Q1: Vercel 部署后端口不对？
A: Vercel 自动处理端口，无需手动配置。确保项目监听 `process.env.PORT`。

### Q2: Docker 部署后访问不到？
A: 检查防火墙设置，确保 5000 端口开放。

### Q3: HTTPS 证书配置失败？
A: 确保域名 DNS 已正确解析，等待 DNS 生效后再配置证书。

### Q4: 如何回滚版本？
A: 使用 Git 回滚或保留上一版本的 Docker 镜像。

---

## 🚀 开始部署吧！

**推荐流程**：
1. 先在 Vercel 快速部署测试
2. 确认功能正常
3. 再迁移到 Docker + 自己的服务器

祝您部署顺利！🎉
