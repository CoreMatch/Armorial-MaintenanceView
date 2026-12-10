<div align="center">
  <img src="frontend/src/assets/images/logo-universal.png" alt="Armorial MaintenanceView" width="180">
  <h1>Armorial MaintenanceView</h1>
  <p><strong>服务凭据，按测试者的方式来操作。</strong></p>
  <p><a href="./README.md">English</a></p>
</div>

Armorial MaintenanceView 是针对 Armorial-Core 服务凭据管理 API 的 Wails
桌面工作台。它按测试者而非管理者的思路构建：部署者一定是技术人员，因此控制台
展示原始请求与原始响应，而不是向导和名册。

## 功能

- **端点工作台。** 模板与契约一一对应（创建客户端、替换 scope、签发替换凭据、
  退役凭据、健康检查）。方法、路径、原始 JSON 请求体均可编辑，也允许自由请求。
- **原始响应检查器。** 状态码、响应头、响应体（美化或原始）、耗时、
  `meta.request_id`。HTTP 4xx/5xx 原样呈现，绝不吞掉。响应中出现
  `client_secret` 时会给出"仅展示一次"警告和复制按钮。
- **可回放历史。** 最近 100 条请求（最新在前），含完整请求/响应对，可回放到
  工作台或导出为 curl。
- **配置与探测。** 编辑 `config.yaml`（上游地址 + Super Client 凭据），带时间
  戳备份与恢复；探测 `/health`（无鉴权）与 Super Client 鉴权（无副作用的
  400/401 判定）。

## 构建

```bash
cd frontend && npm ci && npm run build && cd ..
wails build
```

二进制从工作目录读取 `config.yaml`；仓库中提交的是占位文件，使用前请在本地
设置 `super_client_secret`。

## 范围

仅面向认证服务的服务凭据部署工具。无玩家界面、无注册/中继视图，也没有客户端
名册：上游 API 目前没有 LIST 端点（见 knowledge/0003 中交给 Armorial-Core
线的书面交接）。

## 了解更多

- [Armorial Contract](https://github.com/CoreMatch/MC-Contract) — API 唯一
  事实源（`docs/api/openapi/hrpauth-business.yaml`）
- [Armorial-Core](https://github.com/CoreMatch/Armorial-Core) — 本控制台操作
  的认证服务
- [Armorial Wiki](https://wiki.mcnb.dev/) — 开发者文档

## 许可与来源

本仓库未声明许可证。视觉素材沿用姊妹项目 MatchCoreArena-MaintenanceView 的
`frontend/src/assets/images/logo-universal.png`。