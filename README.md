# F1 Race Archive（私人赛事索引）

这是一个可部署到 Cloudflare Pages 的私人 F1 历史赛事索引站。它不存储、不下载、不转发受版权保护的比赛视频；赛事数据回放直接链接到 Race Telemetry 官方网站。

## 部署到 Cloudflare Pages

1. 在 Cloudflare Dashboard 打开 **Workers & Pages → Create → Pages → Connect to Git**。
2. 选择此 GitHub 仓库。
3. Framework preset 选 **None**；Build command 留空；Build output directory 填 `public`；Root directory 留空。
4. 创建项目并等待首次部署。
5. 在 Pages 项目 **Settings → Variables and Secrets** 的 Production 环境添加：
   - `F1_SITE_PASSWORD`：你自己设置的访问密码。
   - `F1_SESSION_SECRET`：独立随机密钥，建议至少 32 字符。
6. 保存后触发一次新的部署。

注意：Cloudflare Pages Functions 必须通过 Git 集成或 Wrangler 部署。不要使用 Dashboard 的 Direct Upload 模式。

## 使用

打开 Cloudflare 分配的 `*.pages.dev` 地址，输入 `F1_SITE_PASSWORD` 登录。会话 Cookie 为 HttpOnly、Secure、SameSite=Strict，有效期 7 天。

## 内容范围

年份索引覆盖 1950–2026。选择年份会标记/取消本机收藏；进入具体比赛时请在 Race Telemetry 官方 setup 页面选择赛季、赛事和车手。本站不提供转播录像，也不复制第三方网站内容。
