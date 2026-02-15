# Coze 平台内置部署指南

## 🎯 是的！Coze 平台确实有内置部署功能

Coze 平台为您提供了**一键部署**的能力，无需外部服务！

---

## 📋 Coze 部署配置

### 当前项目配置（`.coze` 文件）

```toml
[project]
requires = ["nodejs-24"]

[dev]
build = ["bash", "./scripts/prepare.sh"]
run = ["bash", "./scripts/dev.sh"]
deps = ["git"]

[deploy]
build = ["bash","./scripts/build.sh"]
run = ["bash","./scripts/start.sh"]
deps = ["git"]
```

### 部署脚本

#### 构建脚本（`scripts/build.sh`）
```bash
#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"

cd "${COZE_WORKSPACE_PATH}"

echo "Installing dependencies..."
pnpm install --prefer-frozen-lockfile --prefer-offline --loglevel debug --reporter=append-only

echo "Building the project..."
npx next build

echo "Build completed successfully!"
```

#### 启动脚本（`scripts/start.sh`）
```bash
#!/bin/bash
set -Eeuo pipefail

COZE_WORKSPACE_PATH="${COZE_WORKSPACE_PATH:-$(pwd)}"
PORT=5000
DEPLOY_RUN_PORT="${DEPLOY_RUN_PORT:-$PORT}"

start_service() {
    cd "${COZE_WORKSPACE_PATH}"
    echo "Starting HTTP service on port ${DEPLOY_RUN_PORT} for deploy..."
    npx next start --port ${DEPLOY_RUN_PORT}
}

echo "Starting HTTP service on port ${DEPLOY_RUN_PORT} for deploy..."
start_service
```

---

## 🚀 如何使用 Coze 内置部署

### 方法 1：通过 Coze CLI 命令

#### 1. 构建生产版本
```bash
coze build
```
- 等价于执行：`bash ./scripts/build.sh`
- 自动安装依赖并构建项目

#### 2. 启动生产环境
```bash
coze start
```
- 等价于执行：`bash ./scripts/start.sh`
- 在 5000 端口启动生产服务

### 方法 2：通过 Coze Web UI（推荐 ⭐⭐⭐⭐⭐）

#### 步骤：
1. **打开 Coze 平台界面**
   - 在 Coze 工作区找到您的项目

2. **点击"部署"按钮**
   - 通常在项目右上角或操作区域
   - 按钮可能显示为"Deploy"或"部署"

3. **等待部署完成**
   - Coze 会自动执行构建脚本
   - 构建完成后自动启动服务

4. **获取访问地址**
   - Coze 会提供一个可访问的 URL
   - 类似：`https://your-project.coze.app` 或其他格式

#### 5. 配置自定义域名（tyugifts.com）
   - 在 Coze 项目设置中找到"域名配置"
   - 添加您的域名 `tyugifts.com`
   - 按照提示配置 DNS

---

## 🌐 配置自定义域名（tyugifts.com）

### 在 Coze 平台配置

1. **进入项目设置**
   - 打开您的项目
   - 点击"设置"或齿轮图标

2. **找到域名配置**
   - 选项可能叫"Domains"、"自定义域名"或"绑定域名"

3. **添加域名**
   - 输入：`tyugifts.com`
   - 也可以添加：`www.tyugifts.com`

4. **获取 DNS 配置信息**
   - Coze 会提供需要配置的 DNS 记录
   - 通常是一个 CNAME 记录

5. **在域名提供商配置 DNS**
   ```
   类型：CNAME
   主机记录：@
   记录值：[Coze 提供的 CNAME 地址]
   TTL：600
   ```

6. **等待 DNS 生效**
   - 通常 5-30 分钟
   - 最长可能需要 24-48 小时

7. **配置 HTTPS**
   - Coze 会自动为您的域名配置 SSL 证书
   - 通常免费

---

## 📊 Coze 部署 vs 外部部署对比

| 特性 | Coze 内置部署 | Vercel | 自己的服务器 |
|------|---------------|--------|--------------|
| 部署难度 | ⭐（一键） | ⭐⭐ | ⭐⭐⭐⭐ |
| 成本 | 免费或低费用 | 免费额度 | 需要服务器费用 |
| 控制力 | 中等 | 中等 | 完全控制 |
| 自定义域名 | ✅ 支持 | ✅ 支持 | ✅ 支持 |
| SSL 证书 | ✅ 自动 | ✅ 自动 | ✅ 手动配置 |
| 扩展性 | 中等 | 高 | 完全控制 |
| 推荐指数 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |

---

## 🎯 使用 Coze 部署的优势

### ✅ 优势
1. **零配置部署**
   - `.coze` 文件已配置好所有构建和启动脚本
   - 一键部署，无需额外配置

2. **无缝集成**
   - 代码编辑和部署在同一平台
   - 实时预览和开发环境

3. **免费 SSL 证书**
   - 自动配置 HTTPS
   - 无需手动申请和续期

4. **自动扩展**
   - Coze 负责服务器运维
   - 自动处理流量和负载

5. **版本管理**
   - 自动构建记录
   - 可回滚到历史版本

### ⚠️ 限制
1. **控制力有限**
   - 无法自定义服务器配置
   - 无法安装额外的软件

2. **可能有限制**
   - 流量限制
   - 存储空间限制
   - 请求频率限制

3. **依赖 Coze 平台**
   - 如果 Coze 服务中断，您的服务也会受影响
   - 无法完全控制服务可用性

---

## 🚀 推荐的部署流程

### 方案 A：直接使用 Coze 部署（推荐 ⭐⭐⭐⭐⭐）

#### 适用场景
- ✅ 快速上线
- ✅ 流量不大（< 10,000 访问/天）
- ✅ 无特殊服务器需求
- ✅ 希望零运维

#### 步骤
1. 在 Coze Web UI 点击"部署"按钮
2. 等待构建和部署完成
3. 获取部署 URL
4. 配置自定义域名 `tyugifts.com`
5. 完成！

### 方案 B：Coze 开发 + 外部部署

#### 适用场景
- ✅ 需要完全控制服务器
- ✅ 流量较大
- ✅ 有特殊技术需求
- ✅ 想要多节点部署

#### 步骤
1. 使用 Coze 进行开发和测试
2. 通过 Git 或下载代码包获取源码
3. 在外部服务器部署（参考 `DEPLOYMENT_GUIDE.md`）
4. 配置自定义域名

---

## 📋 当前项目部署状态

### 当前运行状态
```bash
# 检查端口
ss -lptn 'sport = :5000'
```

**结果**：服务正在 5000 端口运行 ✅

### 部署相关文件
```
workspace/projects/
├── .coze                          # Coze 配置文件
├── scripts/
│   ├── build.sh                   # 构建脚本
│   ├── start.sh                   # 启动脚本
│   ├── dev.sh                     # 开发脚本
│   └── prepare.sh                 # 准备脚本
└── package.json                   # 项目配置
```

---

## 🔧 部署检查清单

### 部署前
- [x] 项目代码完整
- [x] `.coze` 配置正确
- [x] 构建脚本可执行
- [x] 启动脚本可执行
- [x] 依赖配置完整（package.json）

### 部署后
- [ ] 服务正常运行
- [ ] 自定义域名配置完成
- [ ] HTTPS 证书生效
- [ ] 所有功能正常工作
- [ ] 性能测试通过

---

## 💡 快速开始

### 今天就能做：
1. **在 Coze Web UI 找到"部署"按钮**
2. **点击部署**
3. **等待完成**
4. **配置自定义域名 tyugifts.com**

### 5 分钟内完成！

---

## ❓ 常见问题

### Q1: Coze 部署的 URL 是什么？
A: 部署完成后，Coze 会提供一个 URL，通常格式为 `https://your-project-id.coze.app` 或类似格式。

### Q2: 如何配置自定义域名？
A: 在 Coze 项目设置中找到域名配置，添加您的域名，然后按照提示配置 DNS。

### Q3: Coze 部署有费用吗？
A: 需要查看 Coze 的定价计划。通常有免费额度，超出后按使用量计费。

### Q4: 可以回滚版本吗？
A: 可以。Coze 会保留构建历史，可以在部署页面选择回滚到之前的版本。

### Q5: 如何查看部署日志？
A: 在 Coze 部署页面可以查看构建和运行日志。

---

## 🎯 最终建议

### 如果您想要：
**最简单的方式** → 使用 **Coze 内置部署** ⭐⭐⭐⭐⭐

**完全控制** → 使用 **外部服务器部署**

**折中方案** → **Coze 开发 + 外部部署**

---

## 📞 需要帮助？

如果您在 Coze 部署过程中遇到问题：

1. 告诉我您卡在哪一步
2. 提供错误信息或截图
3. 我会帮您解决

---

**现在就去 Coze 平台点击"部署"按钮吧！🚀**

祝您部署顺利，tyugifts.com 早日上线！🎉
