// @suvetan/dsh-chat-canvas —— Host 半边：通过 webserver/index-inject 注入「会话画布」的壁纸与文字底板 CSS。
// 字体颜色按用途分四组（主要、次要、链接、反色）；页面配色由 5 个直接颜色控制，蓝色界面跟链接色。
// 设置变化后由 /chat-canvas/theme.css 即时更新。
// 设置：Config 的 volatile 字段由 client.js 的「会话画布」设置页读写。
// 壁纸影响图层控制聊天区/顶栏/输入框；文字底板统一覆盖会话内所有文字下方的底色。
import z from '@deepseek-ai/schemastery'
import { createReadStream, createWriteStream, existsSync, promises as fsp, statSync, unlinkSync } from 'node:fs'
import { basename, join } from 'node:path'
import { homedir } from 'node:os'

const HEX = /^#[0-9a-fA-F]{6}$/
const HEX_OR_EMPTY = /^(#[0-9a-fA-F]{6})?$/
const XDG_OPEN_REQUEST = '/opt/dshbox/xdg-open.request'
const DSHBOX_DIR = '/opt/dshbox'
// 主壁纸、开屏图写入这些配置字段；删除文件时若仍被其中任一字段引用就拒绝。
const MEDIA_FILE_FIELDS = [
  'wallpaperImage',
  'wallpaperSource',
  'wallpaperVideo',
  'wallpaperBlurImage',
  'splashImage',
  'splashSource',
  'splashBlurImage',
]

// 页面配色按 5 个直接颜色映射剩余中性界面色；字体颜色接管普通文字；文字底板接管会话内中性文字底。
// 蓝色界面元素（发送按钮、选中标签/下划线、焦点环、轨迹强调、深度求索中、Toast 操作）跟随链接色；
// 语义色（状态点、diff、JSON、代码高亮、图表等）保留原色，不并入字体颜色。
// 5 个可单独覆盖的界面中性色：卡片底、边框/分隔线、悬停底、选中底。
// 默认由固定页面色给出；有自定义值时整组覆盖。
const UI_CARD_OVERRIDE_TOKENS = [
  '--dsw-alias-card-fill',
  '--dsw-alias-card-tile-fill',
  '--dsw-alias-settings-card-fill',
  '--dsw-alias-hovercard-bg',
  '--dsw-alias-tooltip-bg',
  '--dsw-alias-turn-trigger-bg',
  '--dsw-alias-markdown-code-block-banner',
  '--dsw-alias-illustration-background',
]
const UI_BORDER_OVERRIDE_TOKENS = [
  '--dsw-alias-border-inverted2',
  '--dsw-alias-border-inverted',
  '--dsw-alias-border-l1',
  '--dsw-alias-border-l2-darkmode-thin',
  '--dsw-alias-border-l2',
  '--dsw-alias-border-l3',
  '--dsw-alias-border-l4',
  '--dsw-alias-border-selected',
  '--dsw-alias-appearance-selected-border',
  '--dsw-alias-button-ghost-active-border',
]
const UI_HOVER_OVERRIDE_TOKENS = [
  '--dsw-alias-card-fill-hover',
  '--dsw-alias-interactive-bg-hover',
  '--dsw-alias-interactive-bg-hover-solid',
  '--dsw-alias-interactive-bg-hover-accent',
  '--dsw-alias-button-floating-hover',
  '--dsw-alias-button-ghost-active-hover',
  '--dsw-alias-turn-trigger-bg-hover',
  '--dsw-alias-scrollbar-hover-l1',
  '--dsw-alias-scrollbar-hover-l2',
]
const UI_SELECTED_OVERRIDE_TOKENS = [
  '--dsw-alias-appearance-selected-fill',
  '--dsw-alias-interactive-bg-active',
  '--dsw-alias-button-ghost-active-fill',
  '--dsw-alias-bg-multi-select',
  '--dsw-alias-markdown-code-segment-selected',
  '--dsw-specific-sidebar-nav-item-active',
  '--dsw-specific-sidebar-nav-item-active-accent',
]

function uiRgb(value) {
  const match = /^#([0-9a-fA-F]{6})$/.exec(String(value || ''))
  if (!match) return { r: 15, g: 17, b: 21 }
  const number = parseInt(match[1], 16)
  return { r: (number >> 16) & 255, g: (number >> 8) & 255, b: number & 255 }
}

function uiMix(from, to, weightTo) {
  const a = uiRgb(from)
  const b = uiRgb(to)
  const t = Math.max(0, Math.min(1, Number(weightTo) || 0))
  const channel = (x, y) => Math.round(x + (y - x) * t)
  const hex = (value) => value.toString(16).padStart(2, '0')
  return '#' + hex(channel(a.r, b.r)) + hex(channel(a.g, b.g)) + hex(channel(a.b, b.b))
}

const UI_PAGE_DEFAULTS = {
  bg: '#FFFFFF',
  card: '#F5F5F6',
  border: '#DDDEDE',
  hover: '#F1F1F1',
  selected: '#E7E7E8',
}

const UI_ACCENT_TOKENS = [
  '--dsw-alias-brand-primary',
  '--dsw-alias-brand-primary-new-colorprimary-new-color',
  '--dsw-alias-brand-text',
  '--dsw-alias-button-contrast-fill',
  '--dsw-alias-button-primary-fill',
  '--dsw-alias-button-primary-hover',
  '--dsw-specific-sidebar-right-flash',
]

function uiPageColor(value, fallback) {
  return HEX.test(String(value || '')) ? String(value).toUpperCase() : fallback
}

// 页面配色：5 个直接颜色决定背景、卡片、边框、悬停和选中；
// 其余中性界面色按固定规则从这 5 项取，强调/按钮/蓝色界面跟链接色。
function buildUiPalette(options = {}) {
  const bg = uiPageColor(options.bg, UI_PAGE_DEFAULTS.bg)
  const card = uiPageColor(options.card, UI_PAGE_DEFAULTS.card)
  const border = uiPageColor(options.border, UI_PAGE_DEFAULTS.border)
  const hover = uiPageColor(options.hover, UI_PAGE_DEFAULTS.hover)
  const selected = uiPageColor(options.selected, UI_PAGE_DEFAULTS.selected)
  const accent = uiPageColor(options.linkColor, '#4176E6')
  const tokens = {
    '--dsw-alias-bg-base': bg,
    '--dsw-alias-bg-document-preview': card,
    '--dsw-alias-bg-document-selection': selected,
    '--dsw-alias-bg-layer-1': bg,
    '--dsw-alias-bg-layer-2': bg,
    '--dsw-alias-bg-layer-3': bg,
    '--dsw-alias-bg-module-platform': card,
    '--dsw-alias-bg-overlay': card,
    '--dsw-alias-bg-skeleton': hover,
    '--dsw-alias-brand-primary-invert': bg,
    '--dsw-alias-button-elevated-fill': card,
    '--dsw-alias-button-floating-fill': bg,
    '--dsw-alias-button-primary-dimmed': selected,
    '--dsw-alias-button-tool-bar-fill-invisible': bg,
    '--dsw-alias-button-tool-bar-fill': card,
    '--dsw-alias-button-tool-bar-hover': hover,
    '--dsw-alias-illustration-backing': hover,
    '--dsw-alias-illustration-detail': selected,
    '--dsw-alias-illustration-inset': hover,
    '--dsw-alias-illustration-shadow': hover,
    '--dsw-alias-illustration-surface': card,
    '--dsw-alias-markdown-citation': card,
    '--dsw-alias-markdown-code-block': card,
    '--dsw-alias-markdown-code-segment-unselected': bg,
    '--dsw-alias-markdown-inline-code': card,
    '--dsw-alias-markdown-placeholder': card,
    '--dsw-alias-markdown-tag': card,
    '--dsw-alias-scrollbar-bg-l1': border,
    '--dsw-alias-scrollbar-bg-l2': border,
    '--dsw-alias-switch-thumb': bg,
    '--dsw-alias-toast-bg': card,
    '--dsw-alias-tooltip-key-bg': hover,
    '--dsw-specific-bubble-highlight': hover,
    '--dsw-specific-bubble': card,
    '--dsw-specific-file-upload-track': hover,
    '--dsw-specific-guide-hero': card,
    '--dsw-specific-input-major': bg,
    '--dsw-specific-login-input': card,
    '--dsw-menu-surface-fill': card,
    '--dsw-alias-menu-group-header-fill': card,
    '--dsw-specific-menu': card,
    '--dsw-specific-selector': card,
    '--dsw-specific-sidebar-fill': bg,
    '--dsw-specific-tip': card,
  }
  for (const name of UI_CARD_OVERRIDE_TOKENS) tokens[name] = card
  for (const name of UI_BORDER_OVERRIDE_TOKENS) tokens[name] = border
  for (const name of UI_HOVER_OVERRIDE_TOKENS) tokens[name] = hover
  for (const name of UI_SELECTED_OVERRIDE_TOKENS) tokens[name] = selected
  for (const name of UI_ACCENT_TOKENS) tokens[name] = accent
  return { bg, tokens }
}

// 兼容保留：textTertiary/textCaption/textDimmed、darkText* 和 reasoningCard* 仍接受旧配置，但当前 UI 与注入不再使用；
// 字体颜色统一为四组自定义值（主要、次要、链接、反色），
// 文字底板由 assistantCardEnabled/assistantCardOpacity/assistantCardColor 控制。
export const Config = z.object({
  textPrimary: z.string().pattern(HEX).default('#0F1115').volatile(),
  textSecondary: z.string().pattern(HEX).default('#61666B').volatile(),
  textTertiary: z.string().pattern(HEX).default('#81858C').volatile(),
  textCaption: z.string().pattern(HEX).default('#ADB2B8').volatile(),
  textDimmed: z.string().pattern(HEX).default('#E1E5EE').volatile(),
  linkColor: z.string().pattern(HEX).default('#4176E6').volatile(),
  textOnColor: z.string().pattern(HEX).default('#FFFFFF').volatile(),
  darkTextPrimary: z.string().pattern(HEX).default('#F9FAFB').volatile(),
  darkTextSecondary: z.string().pattern(HEX).default('#CFD3D6').volatile(),
  darkTextTertiary: z.string().pattern(HEX).default('#ADB2B8').volatile(),
  darkTextCaption: z.string().pattern(HEX).default('#81858C').volatile(),
  darkTextDimmed: z.string().pattern(HEX).default('#43454A').volatile(),
  wallpaperImage: z.string().default('').volatile(),
  wallpaperSource: z.string().default('').volatile(),
  wallpaperMedia: z.string().default('').volatile(),
  wallpaperVideo: z.string().default('').volatile(),
  wallpaperVideoScale: z.number().min(0.5).max(3).default(1).volatile(),
  wallpaperVideoRotation: z.number().min(0).max(360).default(0).volatile(),
  wallpaperVideoOffsetX: z.number().min(-1).max(1).default(0).volatile(),
  wallpaperVideoOffsetY: z.number().min(-1).max(1).default(0).volatile(),
  wallpaperVideoBackdropFrame: z.boolean().default(true).volatile(),
  wallpaperVideoBackdropColor: z.string().pattern(HEX).default('#000000').volatile(),
  splashImage: z.string().default('').volatile(),
  splashSource: z.string().default('').volatile(),
  splashOffsetX: z.number().min(-1).max(1).default(0).volatile(),
  splashOffsetY: z.number().min(-1).max(1).default(0).volatile(),
  splashScale: z.number().min(0.5).max(3).default(1).volatile(),
  splashRotation: z.number().min(0).max(360).default(0).volatile(),
  splashBlurBase: z.boolean().default(false).volatile(),
  splashBlurImage: z.string().default('').volatile(),
  // 每次进入 DSH 时是否弹出开屏覆盖层；关闭后新建会话仍显示开屏背景。
  splashOnEnter: z.boolean().default(true).volatile(),
  wallpaperOffsetX: z.number().min(-1).max(1).default(0).volatile(),
  wallpaperOffsetY: z.number().min(-1).max(1).default(0).volatile(),
  wallpaperScale: z.number().min(0.5).max(3).default(1).volatile(),
  wallpaperRotation: z.number().min(0).max(360).default(0).volatile(),
  wallpaperBlurBase: z.boolean().default(false).volatile(),
  wallpaperBlurImage: z.string().default('').volatile(),
  // 顶栏显示壁纸并叠加顶部遮罩的合并开关。
  maskTopEnabled: z.boolean().default(true).volatile(),
  maskColor: z.string().pattern(HEX).default('#ffffff').volatile(),
  // 兼容保留：maskColorDark 不再注入。
  maskColorDark: z.string().pattern(HEX).default('#000000').volatile(),
  // 兼容保留：主色概念已移除，不再参与界面配色。
  uiColor: z.string().pattern(HEX).default('#0F1115').volatile(),
  // 5 个页面颜色；空值使用固定默认值。
  uiBg: z.string().pattern(HEX_OR_EMPTY).default('').volatile(),
  uiCard: z.string().pattern(HEX_OR_EMPTY).default('').volatile(),
  uiBorder: z.string().pattern(HEX_OR_EMPTY).default('').volatile(),
  uiHover: z.string().pattern(HEX_OR_EMPTY).default('').volatile(),
  uiSelected: z.string().pattern(HEX_OR_EMPTY).default('').volatile(),
  maskIntensity: z.number().min(0).max(1).default(0.6).volatile(),
  maskExtent: z.number().min(0).max(400).default(96).volatile(),
  wallpaperOn: z.boolean().default(true).volatile(),
  // 兼容保留：聊天区/顶栏图层已合并，wallChat / wallHeader 不再使用。
  wallChat: z.boolean().default(true).volatile(),
  wallHeader: z.boolean().default(true).volatile(),
  assistantCardEnabled: z.boolean().default(true).volatile(),
  assistantCardOpacity: z.number().min(0).max(1).default(0.82).volatile(),
  assistantCardColor: z.string().pattern(HEX).default('#FFFFFF').volatile(),
  // 输入框卡片的不透明度；颜色由 assistantCardColor（文字底板）或界面底色控制。
  composerOpacity: z.number().min(0).max(1).default(0.82).volatile(),
  // 文字底板上下留白的相对比例；0–2，默认 1（100%），随字号缩放。
  assistantCardPaddingScale: z.number().min(0).max(2).default(1).volatile(),
  // 旧字段：已统一并入 assistantCardEnabled / assistantCardOpacity，保留只为兼容旧配置。
  reasoningCardEnabled: z.boolean().default(true).volatile(),
  reasoningCardOpacity: z.number().min(0).max(1).default(0.55).volatile(),
})

const BASE_CSS = `

/* dsh-chat-canvas */
body:not([data-ds-dark-theme]) [data-chat-flow-kind="user"],
body:not([data-ds-dark-theme]) [data-chat-flow-kind="user"] * {
  background: transparent !important;
}
body:not([data-ds-dark-theme]) [data-question-reply] [class$="_bubble"],
body:not([data-ds-dark-theme]) [data-chat-flow-kind="question-reply"] [class$="_bubble"],
body:not([data-ds-dark-theme]) [data-command-input] [class$="_bubble"],
body:not([data-ds-dark-theme]) [data-chat-flow-kind="command-input"] [class$="_bubble"] {
  background: transparent !important;
}

/* 字体颜色覆盖 */
`


export const name = 'dsh-chat-canvas'
export const inject = ['webServer']

const LIGHT = 'body:not([data-ds-dark-theme])'
const DARK = 'body[data-ds-dark-theme]'
const ROOT = '[class*="centerCol"] [data-phase][class$="_root"]'
const HEADER = '[class*="centerCol"] header'
const DARK_FLAT = 'var(--dsw-alias-bg-base)'
// 壁纸数据放在 DSH_HOME 下；未设置 DSH_HOME 时回退到 ~/.dsh。
function wallpaperDir() {
  return join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'plugin-data', 'chat-canvas')
}
const MAX_IMAGE_BYTES = 50 * 1024 * 1024
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024
const IMAGE_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}
const VIDEO_TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}
const MEDIA_TYPES = { ...IMAGE_TYPES, ...VIDEO_TYPES }

function cleanName(name) {
  const base = basename(String(name || '')).replace(/[\u0000-\u001f/\\]/g, '')
  return base && base !== '.' && base !== '..' ? base : 'wallpaper.png'
}

async function uniqueFile(dir, name) {
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  for (let i = 0; i < 500; i++) {
    const candidate = i === 0 ? name : `${stem}-${i}${ext}`
    const full = join(dir, candidate)
    try {
      await fsp.access(full)
    } catch {
      return full
    }
  }
  return join(dir, `${stem}-${Date.now()}${ext}`)
}

function json(res, body, status = 200) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

function wallpaperUrl(path) {
  if (!path) return ''
  const name = cleanName(basename(path))
  const full = join(wallpaperDir(), name)
  try {
    if (!existsSync(full)) return ''
    const version = Math.floor(statSync(full).mtimeMs)
    return `/chat-canvas/wallpaper?name=${encodeURIComponent(name)}&v=${version}`
  } catch {
    return ''
  }
}

function wallpaperImageUrl(config) {
  return wallpaperUrl(config.wallpaperImage.get())
}

function wallpaperVideoUrl(config) {
  return wallpaperUrl(config.wallpaperVideo.get())
}

function wallpaperBlurUrl(config) {
  return wallpaperUrl(config.wallpaperBlurImage.get())
}

function rgbaOf(hex, alpha) {
  const value = parseInt(String(hex).replace('#', ''), 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`
}

function imageSelectors(prefix, options) {
  const rows = [prefix, `${prefix} #root`]
  if (options.root !== false) rows.push(`${prefix} ${ROOT}`)
  if (options.chat) rows.push(`${prefix} [data-chat-flow]`, `${prefix} [data-conversation-scroll]`)
  if (options.header) rows.push(`${prefix} .dsh-mobile-app-header`, `${prefix} ${HEADER}`)
  return rows.join(',\n')
}

function maskUnderlay(imageUrl, blurUrl, useBlur) {
  if (imageUrl && useBlur) {
    return {
      image: `url("${imageUrl}"), url("${blurUrl}")`,
      sizes: 'cover, cover',
      positions: 'center, center',
      repeats: 'no-repeat, no-repeat',
      attachments: 'fixed, fixed',
    }
  }
  if (imageUrl) {
    return {
      image: `url("${imageUrl}")`,
      sizes: 'cover',
      positions: 'center',
      repeats: 'no-repeat',
      attachments: 'fixed',
    }
  }
}

function appendUiPalette(config, rows) {
  // 页面配色：5 个直接颜色。
  const palette = buildUiPalette({
    bg: config.uiBg.get(),
    card: config.uiCard.get(),
    border: config.uiBorder.get(),
    hover: config.uiHover.get(),
    selected: config.uiSelected.get(),
    linkColor: config.linkColor.get(),
  })
  rows.push(`${LIGHT},\n${DARK} {\n${Object.entries(palette.tokens).map(([name, value]) => `  ${name}: ${value} !important;`).join('\n')}\n}`)
}

function appendTextColors(config, rows) {
  // 字体颜色使用同一组自定义值，接管普通文字：
  // 会话正文、原生界面、标签、链接、反色文字；语义状态色、diff、JSON 和代码高亮保留各自的彩色。
  const textPrimary = config.textPrimary.get()
  const textSecondary = config.textSecondary.get()
  const linkColor = config.linkColor.get()
  const textOnColor = config.textOnColor.get()
  const primaryTextTokens = [
    '--dsw-alias-label-primary',
    '--dsw-alias-label-primary-dimmed',
    '--dsw-alias-label-primary-bluish',
    '--dsw-alias-hovercard-label-primary',
    '--dsw-alias-tooltip-label',
    '--dsw-alias-toast-label',
  ]
  const secondaryTextTokens = [
    '--dsw-alias-label-secondary',
    '--dsw-alias-label-tertiary',
    '--dsw-alias-label-caption',
    '--dsw-alias-label-dimmed',
    '--dsw-alias-label-quaternary',
    '--dsw-alias-label-document-preview',
    '--dsw-alias-menu-icon',
    '--dsw-alias-hovercard-label-secondary',
    '--dsw-alias-hovercard-label-tertiary',
  ]
  const linkTextTokens = [
    '--dsw-alias-link',
    // 蓝色界面元素统一跟链接色：发送按钮、选中标签及下划线、焦点环、轨迹强调、深度求索中、Toast 操作。
    '--dsw-alias-state-business-primary',
    '--dsw-alias-button-info-fill',
    '--dsw-alias-button-info-hover',
    '--dsw-alias-trajectory-accent',
    '--dsw-alias-toast-action',
    '--dsw-alias-label-deep-diving',
  ]
  const onColorTextTokens = [
    '--dsw-alias-label-on-color',
    '--dsw-alias-label-primary-foreground',
    '--dsw-alias-label-primary-inverted',
  ]
  const textVars = [
    ...primaryTextTokens.map((name) => `${name}: ${textPrimary} !important;`),
    ...secondaryTextTokens.map((name) => `${name}: ${textSecondary} !important;`),
    ...linkTextTokens.map((name) => `${name}: ${linkColor} !important;`),
    ...onColorTextTokens.map((name) => `${name}: ${textOnColor} !important;`),
    `--dsw-alias-label-deep-diving-shimmer: color-mix(in srgb, ${linkColor} 55%, transparent) !important;`,
    `--dsw-alias-state-business-tertiary: color-mix(in srgb, ${linkColor} 14%, transparent) !important;`,
    `--dsw-alias-label-shimmer: color-mix(in srgb, ${textPrimary} 35%, transparent) !important;`,
  ]
  rows.push(`${LIGHT},\n${DARK} {\n  ${textVars.join('\n  ')}\n}`)
  // 图标按其所属文字组跟色：输入框/聊天引用 chip 和选中的工作区文件夹跟链接色。
  rows.push(`${LIGHT} [data-composer-seat] [class*="_reference"]:not([class*="_invalid"]),
${DARK} [data-composer-seat] [class*="_reference"]:not([class*="_invalid"]),
${LIGHT} [data-composer-seat] [class*="_chip"]:not([class*="_invalid"]),
${DARK} [data-composer-seat] [class*="_chip"]:not([class*="_invalid"]),
${LIGHT} [data-chat-flow] [class*="_refChip"],
${DARK} [data-chat-flow] [class*="_refChip"],
${LIGHT} [class*="_folderActive"],
${DARK} [class*="_folderActive"] {
  color: var(--dsw-alias-link) !important;
}`)
}

// 页面底色（用于输入框在关闭文字底板时的颜色）。
function interfaceBgColor(config) {
  return uiPageColor(config.uiBg.get(), UI_PAGE_DEFAULTS.bg)
}

function appendTextBackgrounds(config, rows) {
  // 文字底板：回答、思考过程、运行命令、用户消息、代码/引用/diff/JSON、输入卡片、浮层和聊天区底色
  // 统一由 assistantCardEnabled / assistantCardOpacity / assistantCardColor 控制。
  const cardEnabled = config.assistantCardEnabled.get()
  const cardOpacity = config.assistantCardOpacity.get()
  const cardColor = config.assistantCardColor.get()
  const rawPaddingScale = Number(config.assistantCardPaddingScale.get())
  const paddingScale = Number.isFinite(rawPaddingScale) ? Math.max(0, Math.min(2, rawPaddingScale)) : 1
  const padY = (px) => `calc(${px}em / 14 * ${paddingScale})`
  if (cardEnabled && cardOpacity > 0) {
    const alpha = Math.round(cardOpacity * 1000) / 1000
    const cardBg = rgbaOf(cardColor, alpha)
    const cardBgHover = rgbaOf(cardColor, Math.min(1, alpha + 0.12))
    // 会话内中性文字底：代码块/行内代码/引用/占位/标签、输入卡片、菜单、
    // Tooltip/Toast/悬浮卡和 Shiki 背景统一用同一个文字底板色；语义色和 diff 保留原色。
    const cardBgTokens = [
      '--dsw-alias-markdown-code-block',
      '--dsw-alias-markdown-code-block-banner',
      '--dsw-alias-markdown-inline-code',
      '--dsw-alias-markdown-code-segment-selected',
      '--dsw-alias-markdown-code-segment-unselected',
      '--dsw-alias-markdown-citation',
      '--dsw-alias-markdown-placeholder',
      '--dsw-alias-markdown-tag',
      '--dsw-alias-turn-trigger-bg',
      '--dsw-alias-turn-trigger-bg-hover',
      '--dsw-specific-input-major',
      '--dsw-specific-menu',
      '--dsw-menu-surface-fill',
      '--dsw-alias-menu-group-header-fill',
      '--dsw-specific-tip',
      '--dsw-specific-bubble',
      '--dsw-specific-bubble-highlight',
      '--dsw-alias-hovercard-bg',
      '--dsw-alias-tooltip-bg',
      '--dsw-alias-tooltip-key-bg',
      '--dsw-alias-toast-bg',
      '--shiki-background',
    ]
    rows.push(`${LIGHT},\n${DARK} {\n${cardBgTokens.map((name) => `  ${name}: ${cardBg} !important;`).join('\n')}\n}`)
    // 聊天区底色、会话内的计划/交付物/定时任务卡片和通用标签/失败提示也只在会话根内跟文字底板；
    // 会话外的设置页、侧栏等仍用页面配色。
    rows.push(`${ROOT} {
  --dsw-alias-bg-base: ${cardBg} !important;
  --dsw-alias-bg-layer-1: ${cardBg} !important;
  --dsw-alias-bg-layer-2: ${cardBg} !important;
  --dsw-alias-bg-layer-3: ${cardBg} !important;
  --dsw-alias-card-fill: ${cardBg} !important;
  --dsw-alias-card-fill-hover: ${cardBgHover} !important;
  --dsw-alias-bg-module-platform: ${cardBg} !important;
}`)
    const processSelectors = (prefix) => `${prefix} [data-chat-flow-kind="assistant-step"][data-chat-group-part="reasoning"],
${prefix} [data-chat-flow-kind="tool-call"],
${prefix} [data-step-process-body] [data-chat-flow-key]`
    // 用户发出的消息（含 steering、本地回显、问答回答卡片和 /goal 命令输入）共用同一个底板；气泡形状沿用原生。
    const userBubbleSelectors = (prefix) => `${prefix} [data-chat-flow-kind="user"] [data-message-bubble],
${prefix} [data-chat-flow-kind="steering"] [data-message-bubble],
${prefix} [data-pending-steering] [data-message-bubble],
${prefix} [data-submission-echo] [data-message-bubble],
${prefix} [data-question-reply] [class$="_bubble"],
${prefix} [data-chat-flow-kind="question-reply"] [class$="_bubble"],
${prefix} [data-command-input] [class$="_bubble"],
${prefix} [data-chat-flow-kind="command-input"] [class$="_bubble"]`
    rows.push(`${LIGHT} [data-chat-flow-kind="assistant-step"][data-chat-group-part="response"] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 16px;
  padding: calc(8em / 14 * ${paddingScale}) 16px;
  box-shadow: 0 1px 4px rgba(15,23,42,.08);
}`)
    rows.push(`${processSelectors(LIGHT)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.4);
  border-radius: 12px;
  padding: calc(2em / 14 * ${paddingScale}) 14px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-chat-flow-kind="assistant-step"][data-chat-group-part="response"] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.12);
  border-radius: 16px;
  padding: calc(8em / 14 * ${paddingScale}) 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,.3);
}`)
    rows.push(`${processSelectors(DARK)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.1);
  border-radius: 12px;
  padding: calc(2em / 14 * ${paddingScale}) 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    rows.push(`${userBubbleSelectors(LIGHT)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  box-shadow: 0 1px 4px rgba(15,23,42,.08);
}`)
    rows.push(`${userBubbleSelectors(DARK)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.12);
  box-shadow: 0 1px 4px rgba(0,0,0,.3);
}`)
    // 用户发出的消息气泡也跟随上下间距设置；保留原生横向内边距和圆角。
    rows.push(`${userBubbleSelectors(LIGHT)},
${userBubbleSelectors(DARK)} {
  padding-top: calc(10em / 14 * ${paddingScale}) !important;
  padding-bottom: calc(10em / 14 * ${paddingScale}) !important;
}`)
    // 文件改动卡片（“已编辑 N 个文件”）与它自带的头部填充。
    rows.push(`${LIGHT} [data-changed-files] {
  --changes-fill: transparent !important;
  --changes-hover: ${cardBgHover} !important;
  background: ${cardBg} !important;
  border-color: rgba(255,255,255,.55);
  box-shadow: 0 1px 4px rgba(15,23,42,.08);
}`)
    rows.push(`${DARK} [data-changed-files] {
  --changes-fill: transparent !important;
  --changes-hover: ${cardBgHover} !important;
  background: ${cardBg} !important;
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 4px rgba(0,0,0,.3);
}`)
    // 回合状态（已完成/已停止）、过程组标题、任务触发与紧凑回执。
    rows.push(`${LIGHT} [data-turn-process],
${DARK} [data-turn-process] {
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  height: auto;
  padding: calc(2em / 14 * ${paddingScale}) 10px;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  background: ${cardBg} !important;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-turn-process] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    rows.push(`${LIGHT} [data-process-activity],
${DARK} [data-process-activity] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 10px;
  padding: calc(1em / 14 * ${paddingScale}) 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-process-activity] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    rows.push(`${LIGHT} [data-turn-trigger],
${DARK} [data-turn-trigger] {
  background: ${cardBg} !important;
  border-color: rgba(255,255,255,.55);
  box-shadow: 0 1px 4px rgba(15,23,42,.08);
}`)
    rows.push(`${DARK} [data-turn-trigger] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 4px rgba(0,0,0,.3);
}`)
    rows.push(`${LIGHT} [data-generation-continuation],
${DARK} [data-generation-continuation] {
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  padding: calc(2em / 14 * ${paddingScale}) 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-generation-continuation] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 聊天流里剩余的文本状态行：上下文注入、命令/压缩、重试、回合错误、
    // 输出上限提示和系统提示；都套同一层文字底板。
    const statusRowKinds = ['context', 'command', 'manual-compaction', 'compaction', 'model-retry', 'turn-error', 'turn-max-tokens', 'system-prompt']
    const statusRowSelectors = (prefix) => statusRowKinds
      .map((kind) => `${prefix} [data-chat-flow-key][data-chat-flow-kind="${kind}"]`)
      .join(',\n')
    rows.push(`${statusRowSelectors(LIGHT)},
${statusRowSelectors(DARK)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 12px;
  padding: calc(2em / 14 * ${paddingScale}) 14px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${statusRowSelectors(DARK)} {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 运行中的“深度求索中，用时 …”蓝色状态。
    rows.push(`${LIGHT} [data-chat-running] [class$="_runningContent"],
${DARK} [data-chat-running] [class$="_runningContent"] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  padding: 0 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-chat-running] [class$="_runningContent"] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 继承历史分隔中间的说明文字。
    rows.push(`${LIGHT} [data-chat-flow-kind="inherited-history"] [class$="_inheritedHistoryCaption"],
${DARK} [data-chat-flow-kind="inherited-history"] [class$="_inheritedHistoryCaption"] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  padding: calc(2em / 14 * ${paddingScale}) 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-chat-flow-kind="inherited-history"] [class$="_inheritedHistoryCaption"] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 回答/用户消息下方的复制、分支、时钟等操作行。
    rows.push(`${LIGHT} [data-clock],
${DARK} [data-clock] {
  box-sizing: border-box;
  height: auto;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 12px;
  padding: calc(2em / 14 * ${paddingScale}) 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-clock] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 输入框下方的统计胶囊和上下文百分比。底板画在外层 flex 项上，内部居中裁切，
    // 这样标签被省略时图标和底板仍然对齐，也不会把整行撑宽。
    rows.push(`${LIGHT} [data-composer-stat],
${DARK} [data-composer-stat] {
  box-sizing: border-box;
  min-width: 24px !important;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-composer-stat] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    rows.push(`${LIGHT} [data-composer-stat] [class$="_pill"],
${DARK} [data-composer-stat] [class$="_pill"] {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  gap: 0;
  justify-content: center;
  overflow: hidden;
  background: transparent !important;
}`)
    rows.push(`${LIGHT} [data-composer-stat] [class$="_label"],
${DARK} [data-composer-stat] [class$="_label"] {
  transform: translateX(6px);
}`)
    // 窄屏：统计按钮缩到图标大小、收紧输入框下方间距，并裁掉溢出，避免底部撑宽页面。
    rows.push(`@media (max-width: 767px) {
  [data-composer-dock] {
    gap: 4px !important;
  }
  ${LIGHT} [data-composer-stat],
  ${DARK} [data-composer-stat] {
    min-width: 16px !important;
    border: 0 !important;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), 0 1px 3px rgba(15,23,42,.06) !important;
  }
  ${DARK} [data-composer-stat] {
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.12), 0 1px 3px rgba(0,0,0,.25) !important;
  }
  ${LIGHT} [data-composer-stat] [class$="_pill"],
  ${DARK} [data-composer-stat] [class$="_pill"] {
    padding: 0 2px !important;
    line-height: 16px !important;
  }
  ${LIGHT} [data-composer-stat] [class$="_label"],
  ${DARK} [data-composer-stat] [class$="_label"] {
    transform: none;
  }
  [data-composer-dock] .dsh-balance-bar {
    padding-left: 12px !important;
    padding-right: 12px !important;
  }
  [data-composer-dock] [class$="_trigger"] {
    padding-left: 4px !important;
    padding-right: 4px !important;
  }
}`)
    rows.push(`${LIGHT} [data-composer-dock] [class$="_trigger"],
${DARK} [data-composer-dock] [class$="_trigger"] {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-composer-dock] [class$="_trigger"] {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 余额大胶囊跟随文字底板。
    rows.push(`${LIGHT} [data-composer-dock] .dsh-balance-bar,
${DARK} [data-composer-dock] .dsh-balance-bar {
  background: ${cardBg} !important;
  color: var(--dsh-ui-ink, #2b4a66) !important;
}`)
    rows.push(`${LIGHT} [data-composer-dock] .dsh-balance-bar {
  border-color: rgba(255,255,255,.55) !important;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} [data-composer-dock] .dsh-balance-bar {
  border-color: rgba(255,255,255,.12) !important;
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 交付物末尾的 hostStatus 提示和“所有文件”按钮本身没有底色，单独补上文字底板。
    const deliveredStatus = '[data-turn-card] > [class$="_hostStatus"]'
    const deliveredToggle = '[data-turn-card] > [class$="_presented"] + [class$="_toggle"]'
    rows.push(`${LIGHT} ${deliveredStatus},
${DARK} ${deliveredStatus} {
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 12px;
  padding: calc(2em / 14 * ${paddingScale}) 12px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} ${deliveredStatus} {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    rows.push(`${LIGHT} ${deliveredToggle},
${DARK} ${deliveredToggle} {
  box-sizing: border-box;
  width: fit-content;
  max-width: 100%;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 999px;
  padding: calc(2em / 14 * ${paddingScale}) 10px;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
}`)
    rows.push(`${DARK} ${deliveredToggle} {
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 1px 3px rgba(0,0,0,.25);
}`)
    // 新会话页的标题、工作区选择、模式选择。
    const heroCardSelectors = (prefix) => `${prefix} [data-content-phase="hero"] [class$="_titleGroup"],
${prefix} [data-content-phase="hero"] [class$="_fishHitbox"],
${prefix} [data-content-phase="hero"] [class*="_heroWorkspaceRow"] [class$="_workspace"],
${prefix} [data-content-phase="hero"] [class*="_heroWorkspaceRow"] [class$="_seat"]`
    rows.push(`${heroCardSelectors(LIGHT)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.55);
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(15,23,42,.08);
}`)
    rows.push(`${heroCardSelectors(DARK)} {
  box-sizing: border-box;
  background: ${cardBg} !important;
  border: 1px solid rgba(255,255,255,.12);
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0,0,0,.3);
}`)
    rows.push(`${LIGHT} [data-content-phase="hero"] [class$="_titleGroup"],
${DARK} [data-content-phase="hero"] [class$="_titleGroup"] {
  padding: calc(4em / 14 * ${paddingScale}) 12px;
}`)
    rows.push(`${LIGHT} [data-content-phase="hero"] [class$="_fishHitbox"],
${DARK} [data-content-phase="hero"] [class$="_fishHitbox"] {
  padding: calc(3em / 14 * ${paddingScale}) 8px;
}`)
  }
  // 输入框卡片：透明度单独控制；颜色由文字底板控制，关闭时用界面底色。
  const rawComposerOpacity = Number(config.composerOpacity.get())
  const composerOpacity = Number.isFinite(rawComposerOpacity) ? Math.max(0, Math.min(1, rawComposerOpacity)) : 0.82
  const composerColor = cardEnabled && cardOpacity > 0 ? cardColor : interfaceBgColor(config)
  rows.push(`${LIGHT} [data-composer-card],
${DARK} [data-composer-card] {
  background-color: ${rgbaOf(composerColor, Math.round(composerOpacity * 1000) / 1000)} !important;
}`)
}

function buildExtra(config) {
  const rows = []
  const videoUrl = wallpaperVideoUrl(config)
  const hasVideo = Boolean(videoUrl && config.wallpaperOn.get() && config.wallpaperMedia.get() !== 'image')
  const imageUrl = hasVideo ? '' : wallpaperImageUrl(config)
  const blurUrl = config.wallpaperBlurBase.get() ? wallpaperBlurUrl(config) : ''
  const useBlur = Boolean(imageUrl && blurUrl)
  const wallpaperOn = config.wallpaperOn.get()
  const headerOn = config.maskTopEnabled.get()
  const maskIntensity = config.maskIntensity.get()
  const maskExtent = config.maskExtent.get()
  const flatColor = DARK_FLAT
  const hasLightImage = Boolean(imageUrl && wallpaperOn)
  const lightAll = imageSelectors(LIGHT, { chat: true, header: headerOn, root: true })

  const layer = useBlur
    ? {
      image: `url("${imageUrl}"), url("${blurUrl}")`,
      sizes: 'cover, cover',
      positions: 'center, center',
      repeats: 'no-repeat, no-repeat',
      attachments: 'fixed, fixed',
    }
    : {
      image: `url("${imageUrl}")`,
      sizes: 'cover',
      positions: 'center',
      repeats: 'no-repeat',
      attachments: 'fixed',
    }

  // 输入区（含输入框下方的余额条）：壁纸开启时在本层重绘同一张图，并用上沿渐隐遮住滚到下面的会话文字。
  // 伪元素用 position:absolute 留在座位里（裁切到座位宽度），背景用 fixed 与聊天区壁纸对齐。
  const composerRules = (prefix, flat, image) => {
    if (!image) {
      rows.push(`${prefix} [data-composer-seat] { background: transparent !important; }`)
      return
    }
    rows.push(`${prefix} [data-composer-seat] { background: transparent !important; }`)
    rows.push(`${prefix} [data-conversation-content][data-content-phase="active"] [data-composer-seat] {
  will-change: auto !important;
}
${prefix} [data-conversation-content][data-content-phase="active"] [data-composer-seat]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-color: ${flat};
  background-image: ${layer.image} !important;
  background-size: ${layer.sizes} !important;
  background-position: ${layer.positions} !important;
  background-repeat: ${layer.repeats} !important;
  background-attachment: ${layer.attachments} !important;
  -webkit-mask-image: linear-gradient(180deg, transparent 0px, #000 36px);
  mask-image: linear-gradient(180deg, transparent 0px, #000 36px);
}`)
  }

  if (hasLightImage) {
    rows.push(`${lightAll} {
  background-image: ${layer.image} !important;
  background-size: ${layer.sizes} !important;
  background-position: ${layer.positions} !important;
  background-repeat: ${layer.repeats} !important;
  background-attachment: ${layer.attachments} !important;
}`)
  }
  if (hasLightImage && !headerOn) {
    rows.push(`${LIGHT} .dsh-mobile-app-header,
${LIGHT} ${HEADER} { background: ${flatColor} !important; }`)
  }
  if (hasLightImage) {
    composerRules(LIGHT, flatColor, true)
  }
  if (headerOn && wallpaperOn && maskIntensity > 0 && maskExtent > 0 && imageUrl) {
    const mask = `linear-gradient(to bottom, ${rgbaOf(config.maskColor.get(), maskIntensity)} 0px, ${rgbaOf(config.maskColor.get(), 0)} ${maskExtent}px)`
    const under = maskUnderlay(imageUrl, blurUrl, useBlur)
    rows.push(`${LIGHT} ${HEADER} {
  background-image: ${mask}, ${under.image} !important;
  background-size: 100% 100%, ${under.sizes} !important;
  background-position: 0 0, ${under.positions} !important;
  background-repeat: no-repeat, ${under.repeats} !important;
  background-attachment: scroll, ${under.attachments} !important;
}`)
  }

  // 导入壁纸通用；背景 token 保持 DSH 原生。
  if (imageUrl && wallpaperOn) {
    const darkAll = imageSelectors(DARK, { chat: true, header: headerOn, root: true })
    rows.push(`${darkAll} {
  background-image: ${layer.image} !important;
  background-size: ${layer.sizes} !important;
  background-position: ${layer.positions} !important;
  background-repeat: ${layer.repeats} !important;
  background-attachment: ${layer.attachments} !important;
}`)
    if (!headerOn) {
      rows.push(`${DARK} .dsh-mobile-app-header,
${DARK} ${HEADER} { background: ${DARK_FLAT} !important; }`)
    }
    composerRules(DARK, DARK_FLAT, true)
    if (headerOn && maskIntensity > 0 && maskExtent > 0) {
      const mask = `linear-gradient(to bottom, ${rgbaOf(config.maskColor.get(), maskIntensity)} 0px, ${rgbaOf(config.maskColor.get(), 0)} ${maskExtent}px)`
      const under = maskUnderlay(imageUrl, blurUrl, useBlur)
      rows.push(`${DARK} ${HEADER} {
  background-image: ${mask}, ${under.image} !important;
  background-size: 100% 100%, ${under.sizes} !important;
  background-position: 0 0, ${under.positions} !important;
  background-repeat: no-repeat, ${under.repeats} !important;
  background-attachment: scroll, ${under.attachments} !important;
}`)
    }
  }

  // 聊天壁纸视频：视频由客户端固定层播放；这里只把承载壁纸的界面层让出，并保留顶部遮罩与输入区渐隐。
  if (hasVideo) {
    const addVideoLayers = (prefix, maskColor) => {
      rows.push(`${prefix},
${prefix} #root,
${prefix} ${ROOT} { background: transparent !important; }`)
      rows.push(`${prefix} [class$="_frame"]:has(> [data-shell-overlay]),
${prefix} [class$="_frame"]:has(> [data-shell-overlay]) > [class$="_bottomRow"],
${prefix} [class$="_frame"]:has(> [data-shell-overlay]) [class$="_centerCol"] { background: transparent !important; }`)
      rows.push(`${prefix} [data-chat-flow],
${prefix} [data-conversation-scroll] { background: transparent !important; }`)
      if (headerOn) {
        rows.push(`${prefix} .dsh-mobile-app-header,
${prefix} ${HEADER} { background-color: transparent !important; background-image: none !important; }`)
        if (maskIntensity > 0 && maskExtent > 0) {
          const mask = `linear-gradient(to bottom, ${rgbaOf(maskColor, maskIntensity)} 0px, ${rgbaOf(maskColor, 0)} ${maskExtent}px)`
          rows.push(`${prefix} ${HEADER} {
  background-color: transparent !important;
  background-image: ${mask} !important;
  background-size: 100% 100% !important;
  background-position: 0 0 !important;
  background-repeat: no-repeat !important;
  background-attachment: scroll !important;
}`)
        }
      } else {
        rows.push(`${prefix} .dsh-mobile-app-header,
${prefix} ${HEADER} { background: ${flatColor} !important; }`)
      }
      rows.push(`${prefix} [data-composer-seat] { background: transparent !important; }
${prefix} [data-conversation-content][data-content-phase="active"] [data-composer-seat] {
  will-change: auto !important;
}
${prefix} [data-conversation-content][data-content-phase="active"] [data-composer-seat]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  -webkit-mask-image: linear-gradient(180deg, transparent 0px, #000 36px);
  mask-image: linear-gradient(180deg, transparent 0px, #000 36px);
}`)
    }
    addVideoLayers(LIGHT, config.maskColor.get())
    addVideoLayers(DARK, config.maskColor.get())
  }

  // 电脑端（精细指针）：取消输入区遮罩/模糊垫底和主要视觉区限制，
  // 图片壁纸直接铺到输入区与底栏，避免底部露出一条原生底色。
  if (wallpaperOn) {
    rows.push(`html[data-platform] [data-composer-seat],
html[data-windows-titlebar] [data-composer-seat] {
  background: transparent !important;
}
html[data-platform] [data-composer-seat]::before,
html[data-windows-titlebar] [data-composer-seat]::before {
  content: none !important;
  display: none !important;
}`)
    rows.push(`@media (hover: hover) and (pointer: fine) {
  ${LIGHT} [data-composer-seat],
  ${DARK} [data-composer-seat] {
    background: transparent !important;
  }
  ${LIGHT} [data-composer-seat]::before,
  ${DARK} [data-composer-seat]::before {
    content: none !important;
    display: none !important;
  }
}`)
  }
  if (imageUrl && wallpaperOn) {
    const center = (prefix) => `${prefix} [class*="centerCol"],\n${prefix} [data-shell-bottom]`
    rows.push(`html[data-platform] [class*="centerCol"],
html[data-windows-titlebar] [class*="centerCol"],
html[data-platform] [data-shell-bottom],
html[data-windows-titlebar] [data-shell-bottom] {
  background-image: ${layer.image} !important;
  background-size: ${layer.sizes} !important;
  background-position: ${layer.positions} !important;
  background-repeat: ${layer.repeats} !important;
  background-attachment: ${layer.attachments} !important;
}`)
    rows.push(`@media (hover: hover) and (pointer: fine) {
  ${center(LIGHT)} {
    background-image: ${layer.image} !important;
    background-size: ${layer.sizes} !important;
    background-position: ${layer.positions} !important;
    background-repeat: ${layer.repeats} !important;
    background-attachment: ${layer.attachments} !important;
  }
  ${center(DARK)} {
    background-image: ${layer.image} !important;
    background-size: ${layer.sizes} !important;
    background-position: ${layer.positions} !important;
    background-repeat: ${layer.repeats} !important;
    background-attachment: ${layer.attachments} !important;
  }
}`)
  }

  // 这三段会追加到同一条 CSS 里，顺序参与级联，必须保持：调色板 → 字色 → 文字底板。
  appendUiPalette(config, rows)
  appendTextColors(config, rows)
  appendTextBackgrounds(config, rows)

  // 开屏壁纸同时用于新会话页（hero）背景：与开屏壁纸同一张图，同样按屏幕铺满。
  // 聊天会话仍走聊天壁纸；hero 内的聊天壁纸子层置透明，避免聊天壁纸、模糊底和顶部遮罩叠在开屏壁纸上。
  const splashFile = config.splashImage.get()
  const splashUrl = splashFile ? wallpaperUrl(splashFile) : ''
  const splashBlurUrl = config.splashBlurBase.get() ? wallpaperUrl(config.splashBlurImage.get()) : ''
  if (splashUrl) {
    const splashLayers = splashBlurUrl
      ? {
        image: `url("${splashUrl}"), url("${splashBlurUrl}")`,
        sizes: 'cover, cover',
        positions: 'center, center',
        repeats: 'no-repeat, no-repeat',
        attachments: 'fixed, fixed',
      }
      : {
        image: `url("${splashUrl}")`,
        sizes: 'cover',
        positions: 'center',
        repeats: 'no-repeat',
        attachments: 'fixed',
      }
    const heroRoot = (prefix) => `${prefix} [class*="centerCol"] [data-phase="hero"][class$="_root"]`
    const heroContent = (prefix) => `${prefix} [data-conversation-content][data-content-phase="hero"]`
    rows.push(`${heroRoot(LIGHT)},
${heroRoot(DARK)} {
  background-color: #000 !important;
  background-image: ${splashLayers.image} !important;
  background-size: ${splashLayers.sizes} !important;
  background-position: ${splashLayers.positions} !important;
  background-repeat: ${splashLayers.repeats} !important;
  background-attachment: ${splashLayers.attachments} !important;
}
${heroContent(LIGHT)} [data-conversation-scroll],
${heroContent(DARK)} [data-conversation-scroll],
${heroContent(LIGHT)} [data-chat-flow],
${heroContent(DARK)} [data-chat-flow],
${LIGHT} [class*="centerCol"] [data-phase="hero"] header,
${DARK} [class*="centerCol"] [data-phase="hero"] header,
${heroContent(LIGHT)} [data-composer-seat],
${heroContent(DARK)} [data-composer-seat] {
  background: transparent !important;
}`)
  }
  return rows.join('\n')
}

function buildThemeCss(config) {
  // 总开关关闭时只输出标记注释，让客户端刷新后能清掉旧的注入样式。
  if (config.wallpaperOn.get() === false) return '/* dsh-chat-canvas disabled */'
  const parts = [BASE_CSS]
  parts.push(buildExtra(config))
  return parts.join('\n')
}

// DSHBox 的 xdg-open 垫片把“打开配置文件”请求写进固定文件，宿主读取后不删除；
// 残留会让每次打开 DSH 层重放查看器。只在 Host 启动时清一次，不轮询。
export function cleanupStaleXdgOpenRequest(path = XDG_OPEN_REQUEST) {
  try {
    if (!existsSync(path)) return false
    unlinkSync(path)
    return true
  } catch {
    return false
  }
}

export function apply(ctx, config) {
  const cleanupKey = Symbol.for('chat-canvas.xdg-open-cleanup')
  if (!globalThis[cleanupKey]) {
    globalThis[cleanupKey] = true
    // 只清理 DSHBox 的垫片残留；普通 DSH 环境不该动 /opt/dshbox 下的文件。
    if (existsSync(DSHBOX_DIR)) cleanupStaleXdgOpenRequest()
  }
  const webServer = ctx.get('webServer')
  if (webServer && typeof webServer.register === 'function') {
    ctx.effect(() => webServer.register({
      kind: 'prefix',
      path: '/chat-canvas',
      handler: async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://x')
        if (url.pathname === '/chat-canvas/theme.css') {
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            json(res, { ok: false, error: 'method not allowed' }, 405)
            return
          }
          const css = buildThemeCss(config)
          res.writeHead(200, {
            'content-type': 'text/css; charset=utf-8',
            'cache-control': 'no-store',
          })
          if (req.method === 'HEAD') res.end()
          else res.end(css)
          return
        }
        if (url.pathname !== '/chat-canvas/wallpaper') {
          json(res, { ok: false, error: 'not found' }, 404)
          return
        }
        const name = cleanName(url.searchParams.get('name') || '')
        const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
        if (!MEDIA_TYPES[ext]) {
          json(res, { ok: false, error: '只支持 png/jpg/jpeg/webp/gif/mp4/webm' }, 400)
          return
        }
        const maxBytes = VIDEO_TYPES[ext] ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES
        const tooLarge = VIDEO_TYPES[ext] ? '视频超过 1GB' : '图片超过 50MB'
        if (req.method === 'GET' || req.method === 'HEAD') {
          try {
            const full = join(wallpaperDir(), name)
            const total = (await fsp.stat(full)).size
            let start = 0
            let end = total - 1
            let status = 200
            const range = req.headers.range
            if (range) {
              const match = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim())
              if (!match || (match[1] === '' && match[2] === '')) {
                res.writeHead(416, { 'content-range': `bytes */${total}` })
                res.end()
                return
              }
              if (match[1] === '') {
                const suffix = Number(match[2])
                if (!Number.isFinite(suffix) || suffix <= 0) {
                  res.writeHead(416, { 'content-range': `bytes */${total}` })
                  res.end()
                  return
                }
                start = Math.max(0, total - suffix)
              } else {
                start = Number(match[1])
                if (!Number.isFinite(start) || start < 0 || start >= total) {
                  res.writeHead(416, { 'content-range': `bytes */${total}` })
                  res.end()
                  return
                }
                if (match[2] !== '') end = Math.min(total - 1, Number(match[2]))
                if (!Number.isFinite(end) || end < start) {
                  res.writeHead(416, { 'content-range': `bytes */${total}` })
                  res.end()
                  return
                }
              }
              status = 206
            }
            const headers = {
              'content-type': MEDIA_TYPES[ext],
              'accept-ranges': 'bytes',
              // 文件名来自上传时的唯一名，CSS 里的地址还带 v=mtime；内容不会原地变更，可长期缓存。
              'cache-control': 'private, max-age=31536000, immutable',
              'content-length': end - start + 1,
            }
            if (status === 206) headers['content-range'] = `bytes ${start}-${end}/${total}`
            res.writeHead(status, headers)
            if (req.method === 'HEAD') {
              res.end()
              return
            }
            createReadStream(full, { start, end }).pipe(res)
          } catch {
            json(res, { ok: false, error: 'not found' }, 404)
          }
          return
        }
        if (req.method === 'DELETE') {
          const rawName = url.searchParams.get('name') || ''
          if (!rawName || cleanName(rawName) !== rawName) {
            json(res, { ok: false, error: 'invalid name' }, 400)
            return
          }
          const referenced = MEDIA_FILE_FIELDS.some(
            (key) => cleanName(basename(String(config[key].get() || ''))) === name,
          )
          if (referenced) {
            json(res, { ok: false, error: '文件仍在使用中' }, 409)
            return
          }
          try {
            await fsp.rm(join(wallpaperDir(), name), { force: true })
            json(res, { ok: true, value: { name } })
          } catch {
            json(res, { ok: false, error: '删除失败' }, 500)
          }
          return
        }
        if (req.method !== 'POST') {
          json(res, { ok: false, error: 'method not allowed' }, 405)
          return
        }
        const declared = Number(req.headers['content-length'] || 0)
        if (declared > maxBytes) {
          json(res, { ok: false, error: tooLarge }, 413)
          return
        }
        let target
        try {
          await fsp.mkdir(wallpaperDir(), { recursive: true })
          target = await uniqueFile(wallpaperDir(), name)
          const out = createWriteStream(target)
          let bytes = 0
          try {
            for await (const chunk of req) {
              bytes += chunk.length
              if (bytes > maxBytes) {
                const error = new Error(tooLarge)
                error.status = 413
                throw error
              }
              if (!out.write(chunk)) await new Promise(resolve => out.once('drain', resolve))
            }
            await new Promise((resolve, reject) => {
              out.on('finish', resolve)
              out.on('error', reject)
              out.end()
            })
          } catch (error) {
            out.destroy()
            throw error
          }
          json(res, { ok: true, value: { path: basename(target), name: basename(target) } })
        } catch (error) {
          if (target) await fsp.rm(target, { force: true }).catch(() => {})
          json(res, { ok: false, error: (error && error.message) || '保存失败' }, error && error.status === 413 ? 413 : 500)
        }
      },
    }), 'chat-canvas: wallpaper route')
  }
  ctx.on('webserver/index-inject', (table) => {
    table.push({ kind: 'style', text: buildThemeCss(config) })
  })
}
