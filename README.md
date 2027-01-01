# PhotoPeek 📸

> `v2.0.11` — [GitHub](https://github.com/RickXie43/photopeek) | 基于 Electron 的本地照片管理与共享应用。导入照片、创建事件、打标签、在局域网或公网中实时共享浏览。

## 功能特性

- **事件管理** — 以事件（文件夹）为单位组织照片，支持创建、重命名、删除
- **照片导入** — 从文件夹批量导入照片，自动读取 EXIF 元数据（拍摄日期、相机型号等）
- **事件打包** — 将完整事件（原图、RAW、编辑版本、版本顺序与事件元数据）导出为 PhotoPeek 事件包，并校验后导入
- **多版本管理** — 同一照片支持多个版本（RAW + JPEG 自动合并、上传编辑版本），桌面端与 Web 端均支持版本对比（并排/滑动/切换）
- **快速浏览** — 虚拟网格（react-virtuoso）流畅浏览大量照片，支持 Loupe 大图预览
- **标签系统** — 为照片添加彩色标签，支持按标签筛选
- **缩略图缓存** — 自动生成并缓存缩略图，加速浏览
- **缓存自修复** — 打开事件时检查缺失或路径失效的缩略图，在后台逐张重建并动态刷新
- **标签自修复** — 昵称标签可反复添加/取消；启动、切换照片库和打开事件时自动检查失效关联与同名重复标签，修复前保存数据库备份
- **回收站** — 软删除照片，可恢复或永久清空
- **局域网共享** — 一键启动 HTTP + WebSocket 共享，同网络设备浏览器即可查看
- **公网共享** — 通过 Cloudflare Tunnel 生成公网 HTTPS 地址，无需端口转发，任意网络均可访问
- **实时协作** — 访客可加标签、标记本人标签，操作实时同步到所有连接设备
- **智能画质** — Web 端大图默认加载中图（1200px / JPEG 80 品质），点击「加载原图」才加载全分辨率，并显示进度百分比
- **打包下载** — Web 端一键打包下载原图为 ZIP

## 使用说明

### 检查更新

在 **设置 → 关于** 查看当前运行的版本，点击 **检查更新** 对比 GitHub 最新正式版。默认启动时自动检查，在设置中取消勾选并保存即可关闭。自动检查只提示有新版本。

Windows x64 当前用户安装版可点击 **下载并重启**。程序会校验 ZIP 的 SHA-256 和解压后的版本号，安装前请完成导入、导出并停止共享。便携版、macOS 或无法取得校验信息时，请通过 **GitHub 发布页** 下载对应版本。

### 导入照片

1. 点击工具栏 **导入** 按钮，选择包含照片的文件夹
2. 选择目标事件（或创建新事件）
3. 预览待导入文件列表，点击 **开始导入**
4. 应用会自动复制文件、解析 EXIF、生成缩略图

### 浏览照片

- **网格视图** — 默认视图，以缩略图网格展示事件内所有照片
- **大图预览 (Loupe)** — 双击照片或按 `Enter` 进入大图模式
  - `←` `→` / `j` `k` — 切换上一张/下一张
  - `Esc` — 退出大图
  - `Space` — 标记/取消标记"本人标签"
- **多版本管理** — Loupe 大图模式下右侧版本面板支持：
  - 查看照片所有版本（RAW、相机 JPEG、编辑版等）
  - 勾选多个版本进行**并排对比**、**滑动对比** 或 **切换对比**
  - 上传新版本（自动以 `昵称_序号` 命名）
  - 从 Web 端下载单个版本原图
- **照片评级** — 在大图模式下按 `1`-`5` 数字键快速评级

### 标签管理

- 在照片上右键或使用 Inspector 面板添加/移除标签
- 标签支持自定义名称和颜色
- 侧边栏标签列表：点击标签筛选照片，右键标签可编辑或删除

### 局域网共享

1. 点击工具栏 **共享** 按钮，选择要共享的事件
2. 点击 **开始共享**
3. 同局域网内的设备浏览器访问显示的地址即可进入 Web 查看页
4. 手机扫描二维码也可快速进入

### 公网共享（通过 Cloudflare Tunnel）

> 无需路由器端口转发，无需公网 IP

1. 先**启动局域网共享**
2. 在共享信息卡片中点击 **🌐 开启公网共享**
3. 等待几秒，生成 `https://xxxxx.trycloudflare.com` 公网地址
4. 任意网络环境的设备访问该地址即可浏览照片
5. 访客双击照片可加标签，操作实时同步

### Web 端浏览功能

共享打开后，手机/电脑浏览器访问地址即可使用以下功能：

- **照片网格** — 缩略图网格浏览，可调节缩略图大小
- **大图预览** — 点击照片进入大图模式，键盘 `←` `→` / `j` `k` 切换
- **多版本对比** — 右侧版本面板勾选多版本，支持**并排对比**、**滑动对比**（拖拽分割线）和**点击切换**三种模式
- **版本上传** — 在浏览器中直接上传编辑后的版本，自动同步到桌面端
- **三档画质** — 大图默认加载**中图**（1200px / JPEG 80 品质），点击「加载原图」按钮才加载全分辨率原图，加载时显示百分比进度
- **标签过滤** — 按标签筛选照片
- **双击标记** — 双击照片快速添加/移除本人昵称标签
- **打包下载** — 一键打包下载所有照片为 ZIP
- **实时动态** — 其他访客的打标签操作实时显示

> ⚠️ TryCloudflare 快速隧道依赖 Cloudflare 基础设施，部分地区可能较慢。
> 如果速度不理想，可尝试自建 tunnel 服务器或使用 [bore](https://github.com/ekzhang/bore) 等替代方案。

### 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Enter` 或双击 | 进入大图预览 |
| `Esc` | 退出大图 |
| `←` / `→` 或 `k` / `j` | 切换照片 |
| `Space` | 标记/取消标记本人昵称标签 |
| `1`-`5` | 照片评级 |
| `Delete` | 删除照片（软删除） |
| `h` / `l`（Web 大图） | 切换上一张/下一张照片 |
| `j` / `k`（Web 大图） | 循环切换当前照片的版本 |

桌面端先在设置中填写昵称，再在大图模式按 `Space` 添加或取消本人标签。修改昵称立即生效；长按空格不会反复打标，快速连续按键按顺序处理。

标签定义即使暂时没有照片使用也会保留，下次自动复用。自动修复前的数据库保存在照片库的 `backups/tag-repair/`；事件的标签信息与 `event.json` 不一致时以数据库为准更新，损坏的 JSON 先另存为同目录的 `event.json.corrupt-*.bak` 再重建。

## 桌面端快捷键

| 快捷键 | 功能 |
|--------|------|
| `j` / `k` | Loupe 模式下切换照片 |
| `h` / `l` | Loupe 模式下切换上一张/下一张 |

## 技术栈

| 层 | 技术 |
|------|--------|
| 框架 | Electron 39 + React 19 + TypeScript |
| 构建 | electron-vite + electron-builder |
| 样式 | Tailwind CSS 4 |
| 状态管理 | Zustand |
| 数据库 | SQLite (sql.js WASM) |
| 虚拟网格 | react-virtuoso (VirtuosoGrid) |
| 图标 | lucide-react |
| 图片处理 | sharp (缩略图) + exifr (EXIF) |
| 局域网共享 | HTTP + WebSocket + Bonjour (mDNS) |
| 公网隧道 | Cloudflare Tunnel (cloudflared) |

## 项目设置

### 环境要求

- Node.js >= 20
- pnpm（推荐）或 npm

标签与事件 JSON 的回归检查（使用 Node.js 22.18 或更高版本）：

```bash
npm run test:tags
```

### 安装依赖

```bash
pnpm install
```

> 注意：`cloudflared` 包需要在安装时下载二进制文件，请确保网络通畅。如遇 `pnpm` 拦截构建脚本，运行 `pnpm approve-builds cloudflared`。

### 开发运行（不编译，热更新）

```bash
# 启动开发模式（支持热更新，修改代码自动刷新）
pnpm run dev
```

开发模式下会启动 Electron 窗口+ Vite 开发服务器，代码修改后自动热更新，适合日常开发调试。

### 生产构建

```bash
# 仅编译（生成 out/ 目录，不打包安装包）
npm run build

# Windows x64 便携包（ZIP）
npm run build:win

# Windows x64 安装包（在 Windows 上执行；使用 IExpress 自解压 ZIP，不使用 NSIS）
powershell -ExecutionPolicy Bypass -File scripts/build-iexpress-installer.ps1

# macOS Apple Silicon（M1/M2/M3/M4；必须在 macOS 主机上执行）
npm run build:mac-arm64

# macOS Apple Silicon DMG 安装包
npm run build:mac-dmg

# Linux（AppImage / snap / deb）
npm run build:linux
```

各平台构建产物输出在 `dist/` 目录：

| 命令 | 输出文件 | 说明 |
|------|---------|------|
| `npm run build:win` | `dist/photopeek-<版本>-win-x64.zip` | Windows x64 便携版 |
| `scripts/build-iexpress-installer.ps1` | `dist/photopeek-<版本>-win-x64-setup.exe` | Windows x64 安装版；需要先生成对应 ZIP |
| `npm run build:mac-arm64` | `dist/photopeek-<版本>-mac-arm64.zip` | macOS Apple Silicon 便携包 |
| `npm run build:mac-dmg` | `dist/photopeek-<版本>.dmg` | macOS Apple Silicon 磁盘映像安装包 |
| `npm run build:linux` | `dist/photopeek-<版本>.*` | Linux AppImage / snap / deb |

`npm run build:mac-arm64` 会先执行类型检查与生产编译，再由 electron-builder 下载/打包 arm64 Electron 运行时。macOS 构建不能从 Windows 跨平台完成，请在 M 系列 Mac 或 macOS Apple Silicon CI runner 上执行。

### macOS Apple Silicon DMG 构建与安装

在 M 系列 Mac 上按以下流程构建 DMG：

1. 安装 Node.js 20 或更高版本、Git 和 Xcode Command Line Tools（未安装时运行 `xcode-select --install`）。
2. 克隆项目并安装依赖：

   ```bash
   git clone https://github.com/RickXie43/photopeek.git
   cd photopeek
   npm ci
   ```

   如果依赖已安装且没有变更，可跳过 `npm ci`。

3. 构建 DMG：

   ```bash
   npm run build:mac-dmg
   ```

   该命令会先执行 Node 与 Web TypeScript 检查、生成 `out/` 生产文件，再调用 electron-builder 为 arm64 架构生成 DMG。产物位于 `dist/photopeek-<版本>.dmg`。只需要 ZIP 便携包时运行 `npm run build:mac-arm64`。

4. 安装或更新：双击 DMG，将 `photopeek.app` 拖到「应用程序」。更新现有版本时先退出 PhotoPeek，再确认替换旧版。

项目通过 GitHub Actions 自动构建并发布多平台版本。把版本号更新到 `package.json` 和 `package-lock.json` 后，提交并推送版本标签（例如 `v2.0.6`），工作流会分别在 Windows 和 Apple Silicon macOS runner 上执行标签回归测试并构建，校验所有产物后将 Windows ZIP、Windows 安装包、macOS ZIP、macOS DMG 和 SHA-256 清单一起发布到同一个 GitHub Release。任一平台构建失败时不会发布 Release。工作流也可在 **Actions → Build and publish release → Run workflow** 中手动执行已有标签。

当前 macOS DMG 未配置 Apple Developer ID 签名或 notarization（`notarize: false`），适用于自用和测试。公开分发前应配置开发者签名和公证，否则 macOS 可能提示开发者身份无法验证。

### 生成版本发布

请使用 Git 标签触发 GitHub Actions，构建与发布步骤见 [RELEASE_PROCESS.md](./RELEASE_PROCESS.md)。`dist/` 是本地构建目录并由 Git 忽略；发布文件由 GitHub Actions 汇总，不需要在不同电脑间同步或提交 `dist/`。

### 推荐开发工具

- [VS Code](https://code.visualstudio.com/) + [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) + [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
