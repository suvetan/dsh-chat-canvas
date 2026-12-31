# Chat Canvas

Adds wallpapers, a unified text background, text and page colors, a top mask, and an optional splash page to the DSH Web UI.

## Screenshots

| Wallpaper settings | Text background |
| --- | --- |
| ![Wallpaper settings page](docs/screenshots/wallpaper-settings.jpg) | ![Text background page](docs/screenshots/text-background.jpg) |
| Chat wallpaper upload, adjustment preview, and blurred base / 聊天壁纸上传、调整预览与模糊底 | Text background switch, preview, spacing, opacity, and color / 文字底板开关、预览、上下间距、不透明度和颜色 |

## Requirements

- DSH `0.4.x` (`engines.dsh` is `^0.4.0-rc.1`).
- No build step and no runtime dependencies beyond what DSH provides. React comes from the DSH client module table.

## Install

1. Install the bundle from the Plugins page, or add this directory as a local plugin bundle.
2. Enable **Chat Canvas** (`@suvetan/dsh-chat-canvas`).
3. Open **Settings → Chat Canvas**.

Wallpaper and splash files are written to the DSH data directory; plugin settings are saved through DSH's normal configuration.

## Features

- Import a wallpaper image, then drag and pinch to zoom, rotate, and position it. The cropped image, the original source, and an optional blurred base are saved together.
- The wallpaper page has sidebar entries **Chat wallpaper** and **Splash wallpaper**. The Chat wallpaper panel has one uploader that accepts either an image or a video; the file type decides which kind it is. Confirming/saving an image or uploading a video replaces the other kind, so only one chat wallpaper is kept at a time.
- Optional chat-wallpaper video (MP4 / WebM, up to 1GB): muted looping playback, drag/pinch zoom and rotation, 90° rotation, angle/size sliders, and **Re-adjust**. Areas not covered use a blurred captured frame or a solid backdrop. Splash wallpaper remains image-based.
- When **Plugin effects** is on, the chat area and composer use the chat wallpaper. The header has one combined **Show wallpaper in header** switch: on shows the wallpaper with the top mask; off uses a solid header color. The composer area redraws the wallpaper and fades text underneath; on desktop the composer mask/blur is disabled so the wallpaper continues behind it. The composer card keeps DSH's native rounded corners.
- **Plugin effects** is a master switch at the top of Display settings. Turning it off disables wallpaper, mask, text background, page colors, and splash effects and restores the native DSH appearance while keeping saved settings.
- Saving refreshes the plugin's own `<style>` tag; if DSH did not inject it, the client creates it.
- The header mask has color, intensity (0–100%), and fade extent; these apply when the header wallpaper switch is on.
- Page colors use five direct colors: UI background, card surface, border/divider, hover fill, and selected fill. Other neutral interface colors follow fixed mappings (menus, input cards, code blocks, and bubbles use the card color; scrollbars and dividers use the border color; hover and selected use their colors). Buttons, accents, and blue UI use the link color. Semantic colors (status, success/warning/error, charts, diff, JSON, code highlighting) use DSH native colors. A settings-style preview updates live.
- Four text colors: **Primary text**, **Secondary text**, **Link & blue UI**, and **On-color text**; each has a mock conversation preview. Color controls open the color picker only.
- One **Text background** switch, a background color, an opacity control, and vertical spacing (0–200%) control neutral text surfaces inside conversations: replies, reasoning/process rows, run commands, turn statuses, user messages, file changes, new-session controls, composer statistics and balance pills, code blocks, menus, tooltips, toasts, and other neutral surfaces. Diffs, JSON, and semantic tint surfaces keep their colors. The composer has its own opacity control.
- Optional **Splash wallpaper**: upload an image to show it full-screen when entering DSH and on each new session, then tap to enter. It supports its own zoom, rotation, position, and blurred base without the top mask, and becomes the new-session page background after entering. A **Show on entry or new session** switch disables the full-screen cover in both places; the wallpaper remains the new-session background. Chat sessions keep the chat wallpaper. Without an image, DSH uses its native new-session page.
- The Chat wallpaper and Splash wallpaper panels each have an adjustable preview, with the blurred-base setting directly below; the text-background preview sits in its own section.
- The settings title has a small **?** button that opens a short plugin introduction.
- Settings are split into pages (Wallpaper settings, Text cards, Colors, Display settings). Wallpaper settings has Chat wallpaper and Splash wallpaper; Colors has Text colors and Page colors. Only the active main category shows its two subitems. Each editable item has its own **Reset**; the sidebar keeps **Save** and **Reset all**. Display settings has the master switch at its top.

## Usage notes

- Clicking **Apply & save** in the wallpaper or splash preview commits that crop immediately. The bottom **Save** button does the same when an uncommitted wallpaper or splash edit is detected.
- Wallpaper images are stored under `$DSH_HOME/plugin-data/chat-canvas/` (falling back to `~/.dsh/plugin-data/chat-canvas/` when `DSH_HOME` is unset). The plugin serves them only through its own local DSH route; they are not sent to an external service.
- The splash wallpaper uses the same local store, supports its own zoom, rotation, position, and blur base without the top mask, and is reused as the new-session page background after entering. Its **Show on entry or new session** switch controls the full-screen cover on entry and on new sessions; the wallpaper background remains when it is off.
- Disabling the plugin removes its styling and restores the native DSH appearance. Uploaded wallpaper files remain in the data directory.

## Compatibility notes

- Targets DSH `0.4.x`. The plugin styles DSH's conversation DOM and depends on data attributes such as `[data-chat-flow-kind]` and `[data-composer-seat]`. User-authored bubbles also rely on the `[data-question-reply]` and `[data-command-input]` wrappers and a `_bubble` class suffix for question answer cards and `/goal` command inputs. The splash overlay uses the `shell.overlay` slot and detects new sessions from `[data-conversation-content][data-content-phase="hero"]`; the new-session background also relies on the `[data-phase="hero"]` conversation root and that same marker. Chat sessions keep the configured wallpaper. If a future DSH release changes those surfaces, the affected selectors may need updating.
- The settings page uses the page colors for its own surfaces and the text colors for its text so it stays readable over wallpapers. The chat surfaces use DSH tokens plus the configured overrides.
- The plugin has no telemetry and makes no external network requests.

## Development

The source repository is <https://github.com/suvetan/dsh-chat-canvas>. This package is plain JavaScript with no bundler. Run the syntax checks with:

```sh
npm run check
npm test
```

`npm test` requires a DSH installation: link its runtime `node_modules` at the repository root (the Host tests import `@deepseek-ai/schemastery`). The distributed package excludes tests; they are for the source repository.

`client.js` uses DSH's browser module-loader format. The package name and client module id are `@suvetan/dsh-chat-canvas`; the feature namespace stays `chat-canvas` (route `/chat-canvas`, storage `plugin-data/chat-canvas`, settings section id `chat-canvas`), and the CSS marker stays `dsh-chat-canvas`. If the package name changes, keep the package id, patch row id/name, client module id, and `ENTRY_ID` in sync.

## 中文说明

为 DSH Web 会话添加壁纸、文字底板、字体与页面颜色、顶部遮罩和可选开屏页。

### 安装

1. 从插件页安装该 bundle，或把本目录作为本地插件添加。
2. 启用“会话画布”（`@suvetan/dsh-chat-canvas`）。
3. 打开“设置 → 会话画布”。

无需构建，也没有额外的运行时依赖。

### 功能

- 导入壁纸后可拖动、双指缩放和旋转，并调整位置；裁好的图、原图和可选的模糊底会一起保存。
- 壁纸页的侧栏分为“聊天壁纸”和“开屏壁纸”。聊天壁纸只有一个上传入口，图片和视频都从这里上传，文件类型决定壁纸类型；确认图片或上传视频时会清掉另一类，只保留一份聊天壁纸。
- 可选聊天壁纸视频（MP4 / WebM，上限 1GB）：静音循环播放，支持拖动、双指缩放、90° 旋转、角度/大小滑条和“重新调整”；未铺满处用截取并模糊的视频帧垫底，另有纯色底。开屏壁纸仍使用图片。
- 总开关开启时，聊天区和输入区使用聊天壁纸。顶栏有一个合并开关“顶栏显示壁纸”：开启后顶栏显示壁纸并叠加顶部遮罩；关闭后顶栏使用纯色。输入区会重绘壁纸并用上沿渐隐遮住文字；电脑端取消输入区遮罩和模糊垫底，让壁纸直接铺到输入区和底栏。输入框保持 DSH 原生圆角。
- “插件效果启用”是显示设置页最上方的总开关。关闭后壁纸、遮罩、文字底板、页面配色和开屏效果全部停用，恢复 DSH 原生外观，已保存的配置保留。
- 保存时会刷新插件自己的 `<style>` 标签；如果 DSH 没有注入，客户端会自建标签。
- 顶部遮罩包含颜色、强度（0–100%）和渐隐范围；这些设置只在“顶栏显示壁纸”开启时生效。
- 页面配色使用 5 个直接颜色：界面底色、卡片底、边框/分隔线、悬停底、选中底。其余中性界面色按固定规则映射（菜单、输入卡片、代码块和气泡使用卡片底；滚动条和分隔线使用边框；悬停和选中使用对应颜色）。按钮、强调色和蓝色界面使用链接色。状态色、成功/警告/错误、图表、diff、JSON 和代码高亮等语义色保持 DSH 原生色。页面颜色页有模拟设置页的实时预览。
- 字体颜色分为主要文字、次要文字、链接与蓝色界面、反色文字四组，各带模拟会话预览。颜色项只开色盘，不再有 HEX 输入框。
- 一个“文字底板”开关、底板颜色、不透明度滑条和上下间距（0–200%）统一控制会话内中性文字底板：回答、思考/过程、运行命令、回合状态、用户消息、文件改动、新会话控件、输入框下方统计和余额胶囊、代码块、菜单、提示、气泡、悬浮卡、Tooltip、Toast 等中性区域。diff、JSON 和语义浅底保留彩色。输入框另有不透明度设置。
- 可选“开屏壁纸”：上传图片后，开屏壁纸可像聊天壁纸一样调整缩放、旋转、位置和模糊底，但不套顶部遮罩；进入 DSH 和新会话时全屏显示，点一下进入，进入后的新会话页背景也使用这张图，聊天会话仍用聊天壁纸。“进入或新建会话时弹出”开关可关闭两处的全屏覆盖，关闭后壁纸仍作为新会话页背景；未设置时使用 DSH 原生新会话页。
- 聊天壁纸和开屏壁纸各有自己的可调预览，对应的模糊底设置紧跟各自预览下方；文字底板预览在“文字底板”页内。
- 设置页标题右侧有个小问号，点开显示插件简介。
- 设置按“壁纸设置、文字底板、颜色设置、显示设置”分为四页；壁纸设置侧栏分“聊天壁纸 / 开屏壁纸”，颜色设置侧栏分“字体颜色 / 页面颜色”，只有当前主项展开它的两个子项。每个可编辑项旁有单独的“重置”按钮；侧栏始终有“保存”和“恢复默认”；总开关在显示设置页最上方。

### 存储位置

壁纸和开屏壁纸都保存在 `$DSH_HOME/plugin-data/chat-canvas/`；未设置 `DSH_HOME` 时使用 `~/.dsh/plugin-data/chat-canvas/`。图片只通过插件自己的本地 DSH 路由访问，不会发到外部服务。开屏壁纸支持独立的缩放、旋转、位置和模糊底（不套顶部遮罩），并继续作为进入后的新会话页背景；“进入或新建会话时弹出”控制进入和新会话两处的全屏覆盖，关闭后新会话页仍保留壁纸背景。

### 兼容性

目标版本为 DSH `0.4.x`。插件会覆盖部分会话 DOM 的样式，并依赖 `[data-chat-flow-kind]`、`[data-composer-seat]` 等内部数据属性；你发出的气泡还依赖 `[data-question-reply]`、`[data-command-input]` 外层和 `_bubble` 类名后缀来覆盖问答回答卡片与 `/goal` 命令输入；开屏壁纸使用 `shell.overlay` 插槽，并通过 `[data-conversation-content][data-content-phase="hero"]` 判断新会话；新会话背景还依赖 `[data-phase="hero"]` 的会话根元素和同一个 hero 标记，聊天会话仍使用配置的壁纸。如果后续 DSH 改动这些结构，相关选择器可能需要调整。设置页用页面颜色画底、字体颜色画字，因此压在壁纸上仍然可读。

## License

MIT. See [LICENSE](LICENSE).
