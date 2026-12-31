const mod = await import('../index.js?v=' + Date.now())
const base = {
  textPrimary: '#0F1115', textSecondary: '#61666B', textTertiary: '#81858C', textCaption: '#ADB2B8', textDimmed: '#E1E5EE', linkColor: '#4176E6', textOnColor: '#FFFFFF',
  darkTextPrimary: '#F9FAFB', darkTextSecondary: '#CFD3D6', darkTextTertiary: '#ADB2B8', darkTextCaption: '#81858C', darkTextDimmed: '#43454A',
  wallpaperImage: '', wallpaperSource: '', wallpaperMedia: '', wallpaperVideo: '',
  wallpaperVideoScale: 1, wallpaperVideoRotation: 0, wallpaperVideoOffsetX: 0, wallpaperVideoOffsetY: 0,
  wallpaperVideoBackdropFrame: true, wallpaperVideoBackdropColor: '#000000',
  splashImage: '', splashSource: '', splashOffsetX: 0, splashOffsetY: 0, splashScale: 1, splashRotation: 0, splashBlurBase: false, splashBlurImage: '',
  wallpaperOffsetX: 0, wallpaperOffsetY: 0, wallpaperScale: 1, wallpaperRotation: 0, wallpaperBlurBase: false, wallpaperBlurImage: '',
  maskTopEnabled: true, maskColor: '#ffffff', maskColorDark: '#000000', uiColor: '#0F1115',
  uiBg: '', uiCard: '', uiBorder: '', uiHover: '', uiSelected: '',
  maskIntensity: 0.6, maskExtent: 96,
  wallpaperOn: true, wallChat: true, wallHeader: true,
  assistantCardEnabled: true, assistantCardOpacity: 0.82, assistantCardColor: '#FFFFFF', composerOpacity: 0.82, assistantCardPaddingScale: 1, reasoningCardEnabled: true, reasoningCardOpacity: 0.55,
}
const configFor = (overrides) => {
  const values = { ...base, wallpaperOn: true, wallpaperImage: 'saved-image.png', wallpaperVideo: 'saved-video.mp4', ...overrides }
  return new Proxy({}, { get: (_, key) => ({ get: () => values[key] }) })
}
const cssFor = (overrides) => {
  let handler = null
  const ctx = {
    get: (name) => name === 'webServer' ? { register: () => () => {} } : undefined,
    effect: (fn) => fn(),
    on: (event, fn) => { if (event === 'webserver/index-inject') handler = fn },
  }
  mod.apply(ctx, configFor(overrides))
  const table = []
  handler(table)
  return table.map((x) => x.text || '').join('\n')
}
const imageCss = cssFor({ wallpaperMedia: 'image' })
const videoCss = cssFor({ wallpaperMedia: 'video' })
const emptyCss = cssFor({ wallpaperMedia: '' })
const noImageCss = cssFor({ wallpaperMedia: 'image', wallpaperImage: '' })
const frameSelector = '[class$="_frame"]:has(> [data-shell-overlay])'
const cardCss = cssFor({ assistantCardEnabled: true, assistantCardOpacity: 0.5, assistantCardColor: '#ff0000' })
const cardBgCount = (cardCss.match(/(?<![\w-])background: rgba\(255, 0, 0, 0\.5\) !important;/g) || []).length
const cardHoverCount = (cardCss.match(/--changes-hover: rgba\(255, 0, 0, 0\.62\) !important;/g) || []).length
const cardExtraSelectors = ['[data-turn-process]', '[data-process-activity]', '[data-turn-trigger]', '[data-generation-continuation]', '[data-clock]', '[data-composer-stat] [class$="_pill"]', '[data-composer-dock] [class$="_trigger"]', '[class$="_fishHitbox"]', '[data-turn-card] > [class$="_hostStatus"]', '[data-turn-card] > [class$="_presented"] + [class$="_toggle"]']
const cardExtras = cardExtraSelectors.every((selector) => cardCss.includes(selector))
const cardPaddingTight = !cardCss.includes('padding: 10px 14px') && !cardCss.includes('padding: 14px 16px') && !cardCss.includes('padding: 4px 14px')
  && (cardCss.match(/padding: calc\(2em \/ 14 \* 1\) 14px;/g) || []).length >= 3
  && (cardCss.match(/padding: calc\(8em \/ 14 \* 1\) 16px;/g) || []).length >= 2
const cardPaddingScaledCss = cssFor({ assistantCardPaddingScale: 2 })
const cardPaddingClampedCss = cssFor({ assistantCardPaddingScale: 3 })
const cardPaddingScaled = cardPaddingScaledCss.includes('padding: calc(2em / 14 * 2) 14px;')
  && cardPaddingScaledCss.includes('padding: calc(8em / 14 * 2) 16px;')
  && cardPaddingScaledCss.includes('padding-top: calc(10em / 14 * 2) !important;')
  && cardPaddingScaledCss.includes('padding-bottom: calc(10em / 14 * 2) !important;')
  && cardPaddingClampedCss.includes('padding: calc(2em / 14 * 2) 14px;')
  && !cardPaddingClampedCss.includes('padding: calc(2em / 14 * 3) 14px;')
const paletteMain = cssFor({})
const paletteSurfaces = ['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-3', '--dsw-specific-input-major', '--dsw-specific-sidebar-fill']
const paletteDefaultBg = paletteSurfaces.every((token) => paletteMain.includes(`${token}: #FFFFFF !important`))
const paletteDefaults = [
  ['--dsw-alias-bg-base', '#FFFFFF'], ['--dsw-alias-card-fill', '#F5F5F6'], ['--dsw-alias-card-fill-hover', '#F1F1F1'],
  ['--dsw-alias-border-l2', '#DDDEDE'], ['--dsw-alias-interactive-bg-hover', '#F1F1F1'],
  ['--dsw-alias-appearance-selected-fill', '#E7E7E8'],
].every(([token, value]) => paletteMain.includes(`${token}: ${value} !important`))
  && !paletteMain.includes('color-scheme:')
const paletteOverrides = cssFor({ uiBg: '#F0F0F0', uiCard: '#111111', uiBorder: '#333333', uiHover: '#555555', uiSelected: '#777777', linkColor: '#3366FF' })
const paletteOverridesApplied = [
  ['--dsw-alias-bg-base', '#F0F0F0'], ['--dsw-alias-card-fill', '#111111'], ['--dsw-alias-border-l2', '#333333'],
  ['--dsw-alias-interactive-bg-hover', '#555555'], ['--dsw-alias-appearance-selected-fill', '#777777'],
  ['--dsw-alias-brand-primary', '#3366FF'], ['--dsw-alias-button-primary-fill', '#3366FF'],
].every(([token, value]) => paletteOverrides.includes(`${token}: ${value} !important`))
const paletteNoMainColor = !cssFor({ uiColor: '#ABCDEF' }).includes('--dsw-alias-brand-primary: #ABCDEF !important')
const paletteIndependent = cssFor({ uiColor: '#112233', textPrimary: '#AB12CD' })

// 字体颜色接管普通文字（正文、原生界面、标签、反色）；语义色、diff、JSON、Shiki 保持彩色。
const textTunedCss = cssFor({ uiColor: '#112233', textPrimary: '#AB12CD', textSecondary: '#12AB34', linkColor: '#3366FF', textOnColor: '#FFF0AA' })
const primaryTextTokens = [
  '--dsw-alias-label-primary', '--dsw-alias-label-primary-dimmed', '--dsw-alias-label-primary-bluish',
  '--dsw-alias-hovercard-label-primary', '--dsw-alias-tooltip-label', '--dsw-alias-toast-label',
]
const secondaryTextTokens = [
  '--dsw-alias-label-secondary', '--dsw-alias-label-tertiary', '--dsw-alias-label-caption', '--dsw-alias-label-dimmed',
  '--dsw-alias-label-quaternary', '--dsw-alias-label-document-preview',
  '--dsw-alias-menu-icon', '--dsw-alias-hovercard-label-secondary', '--dsw-alias-hovercard-label-tertiary',
]
const linkTextTokens = ['--dsw-alias-link']
const onColorTextTokens = ['--dsw-alias-label-on-color', '--dsw-alias-label-primary-foreground', '--dsw-alias-label-primary-inverted']
const textVarRule = (token, color) => textTunedCss.includes(`${token}: ${color} !important;`)
const textFollowsConfig = primaryTextTokens.every((token) => textVarRule(token, '#AB12CD'))
  && secondaryTextTokens.every((token) => textVarRule(token, '#12AB34'))
  && linkTextTokens.every((token) => textVarRule(token, '#3366FF'))
  && onColorTextTokens.every((token) => textVarRule(token, '#FFF0AA'))
  && textVarRule('--dsw-alias-label-shimmer', 'color-mix(in srgb, #AB12CD 35%, transparent)')
const textIsIndependentOfMain = !textTunedCss.includes('--dsw-alias-label-primary: #112233')
  && !/\[role="dialog"\][^{]*\{[^}]*--dsw-alias-label-primary/.test(textTunedCss)
  && !textTunedCss.includes('[role="dialog"]')

// 语义色恢复彩色：状态点/状态文字、diff、JSON、图表和 Shiki 高亮不再被主色或字体色覆盖；
// 蓝色界面元素（发送键、选中标签及下划线、焦点环、轨迹强调、深度求索中、Toast 操作）跟链接色。
const semanticColorsRestored = !textTunedCss.includes('--dsw-alias-state-error-primary')
  && !textTunedCss.includes('--dsw-alias-state-success-primary')
  && !textTunedCss.includes('--dsw-alias-state-warn-primary')
  && !textTunedCss.includes('--dsw-alias-state-done-primary')
  && !textTunedCss.includes('--dsw-alias-chart-messages')
  && !textTunedCss.includes('--dsw-alias-file-diff-added-bg')
  && !textTunedCss.includes('--dsw-alias-json-tree-keyword')
  && !textTunedCss.includes('--shiki-token-keyword')
  && !textTunedCss.includes('--shiki-token-comment')
  && !textTunedCss.includes('--shiki-token-link')
  && !textTunedCss.includes('--shiki-foreground')
const blueUiFollowsLink = [
  '--dsw-alias-state-business-primary',
  '--dsw-alias-button-info-fill',
  '--dsw-alias-button-info-hover',
  '--dsw-alias-trajectory-accent',
  '--dsw-alias-toast-action',
  '--dsw-alias-label-deep-diving',
].every((token) => textVarRule(token, '#3366FF'))
  && textVarRule('--dsw-alias-state-business-tertiary', 'color-mix(in srgb, #3366FF 14%, transparent)')
  && textVarRule('--dsw-alias-label-deep-diving-shimmer', 'color-mix(in srgb, #3366FF 55%, transparent)')
const paletteTextNoMain = !paletteIndependent.includes('--dsw-alias-brand-primary: #112233 !important')
  && paletteIndependent.includes('--dsw-alias-label-primary: #AB12CD !important')

// 文字底板：代码/Markdown/输入卡片/菜单/浮层/Shiki 背景统一切换为底板色；diff、JSON 悬停和语义浅底保持彩色。
const cardBgTokens = [
  '--dsw-alias-markdown-code-block', '--dsw-alias-markdown-code-block-banner', '--dsw-alias-markdown-inline-code',
  '--dsw-alias-markdown-code-segment-selected', '--dsw-alias-markdown-code-segment-unselected',
  '--dsw-alias-markdown-citation', '--dsw-alias-markdown-placeholder', '--dsw-alias-markdown-tag',
  '--dsw-alias-turn-trigger-bg', '--dsw-alias-turn-trigger-bg-hover',
  '--dsw-specific-input-major', '--dsw-specific-menu', '--dsw-menu-surface-fill',
  '--dsw-alias-menu-group-header-fill', '--dsw-specific-tip', '--dsw-specific-bubble', '--dsw-specific-bubble-highlight',
  '--dsw-alias-hovercard-bg', '--dsw-alias-tooltip-bg', '--dsw-alias-tooltip-key-bg', '--dsw-alias-toast-bg',
  '--shiki-background',
]
const cardBgTokensCovered = cardBgTokens.every((token) => cardCss.includes(`${token}: rgba(255, 0, 0, 0.5) !important;`))
const semanticNotCard = !cardCss.includes('--dsw-alias-code-diff-added: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-file-diff-added-bg: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-file-diff-deleted-bg: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-json-tree-hover: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-state-success-tertiary: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-state-warn-tertiary: rgba(255, 0, 0')
  && !cardCss.includes('--dsw-alias-state-business-tertiary: rgba(255, 0, 0')
const cardChatArea = cardCss.includes('[class*="centerCol"] [data-phase][class$="_root"] {\n  --dsw-alias-bg-base: rgba(255, 0, 0, 0.5) !important;\n  --dsw-alias-bg-layer-1: rgba(255, 0, 0, 0.5) !important;')
  && cardCss.includes('--dsw-alias-card-fill: rgba(255, 0, 0, 0.5) !important;')
  && cardCss.includes('--dsw-alias-card-fill-hover: rgba(255, 0, 0, 0.62) !important;')
  && cardCss.includes('--dsw-alias-bg-module-platform: rgba(255, 0, 0, 0.5) !important;')
const cardOffCss = cssFor({ assistantCardEnabled: false })
const cardOffNoOverride = !cardOffCss.includes('--dsw-alias-markdown-code-block: rgba')
  && !cardOffCss.includes('--dsw-specific-input-major: rgba')
  && !cardOffCss.includes('--shiki-background: rgba')
  && !cardOffCss.includes('--dsw-alias-bg-base: rgba(255, 0, 0')
const composerCss = cssFor({ assistantCardEnabled: true, assistantCardOpacity: 0.5, assistantCardColor: '#ff0000', composerOpacity: 0.6 })
const composerInputOpacity = composerCss.includes('[data-composer-card]')
  && composerCss.includes('background-color: rgba(255, 0, 0, 0.6) !important;')
const composerFallbackCss = cssFor({ assistantCardEnabled: false, composerOpacity: 0.5 })
const composerInputFallback = composerFallbackCss.includes('[data-composer-card]')
  && composerFallbackCss.includes('background-color: rgba(255, 255, 255, 0.5) !important;')
const composerAlwaysWallpaper = imageCss.includes('[data-composer-seat]::before')
  && !Object.hasOwn(mod.Config.dict, 'wallComposer')
  && Object.hasOwn(mod.Config.dict, 'composerOpacity')

const paletteNewTokens = ['--dsw-alias-markdown-inline-code', '--dsw-specific-selector', '--dsw-alias-button-floating-fill', '--dsw-alias-button-elevated-fill', '--dsw-specific-sidebar-nav-item-active', '--dsw-alias-label-primary-inverted']
const paletteNewTokensApplied = paletteNewTokens.every((token) => paletteMain.includes(`${token}: `))
const paletteAllCovered = new Set([...paletteMain.matchAll(/(--dsw-[\w-]+)\s*:/g)].map((m) => m[1])).size >= 80
const headerOffCss = cssFor({ wallpaperMedia: 'image', maskTopEnabled: false })
const headerOffUsesSolid = headerOffCss.includes('body:not([data-ds-dark-theme]) .dsh-mobile-app-header,\nbody:not([data-ds-dark-theme]) [class*="centerCol"] header { background: var(--dsw-alias-bg-base) !important; }')
const headerOnHasWallpaper = imageCss.includes('body:not([data-ds-dark-theme]) .dsh-mobile-app-header,')
const layerTogglesIgnored = cssFor({ wallpaperMedia: 'image', wallChat: false, wallHeader: false }) === imageCss
const masterOffCss = cssFor({ wallpaperOn: false })
const masterOff = masterOffCss.includes('dsh-chat-canvas disabled')
  && !masterOffCss.includes('--dsw-alias-bg-base')
  && !masterOffCss.includes('saved-image.png')
const result = {
  imageHasImageUrl: imageCss.includes('saved-image.png'),
  imageHasNoFrameTransparency: !imageCss.includes(frameSelector),
  videoUsesFrameTransparency: videoCss.includes(frameSelector),
  videoOmitsImageCss: !videoCss.includes('saved-image.png"'),
  legacyEmptyUsesVideo: emptyCss.includes(frameSelector),
  imageModeWithoutImageFallsBackToVideo: noImageCss.includes(frameSelector) ? true : null,
  cardBgCount,
  cardHoverCount,
  cardColorNotFixedWhite: !cardCss.includes('background: rgba(255, 255, 255, 0.5) !important;'),
  cardExtras,
  cardPaddingTight,
  cardPaddingScaled,
  paletteDefaultBg,
  paletteDefaults,
  paletteOverridesApplied,
  paletteNoMainColor,
  textTunedCss: Boolean(textTunedCss),
  textFollowsConfig,
  textIsIndependentOfMain,
  semanticColorsRestored,
  blueUiFollowsLink,
  paletteTextNoMain,
  cardBgTokensCovered,
  semanticNotCard,
  cardChatArea,
  cardOffNoOverride,
  composerInputOpacity,
  composerInputFallback,
  composerAlwaysWallpaper,
  paletteNewTokensApplied,
  paletteAllCovered,
  masterOff,
  headerOffUsesSolid,
  headerOnHasWallpaper,
  layerTogglesIgnored,
}
console.log(result)
if (!paletteDefaultBg || !paletteDefaults || !paletteOverridesApplied || !paletteNoMainColor || !textFollowsConfig || !textIsIndependentOfMain || !semanticColorsRestored || !blueUiFollowsLink || !paletteTextNoMain || !paletteNewTokensApplied || !paletteAllCovered) process.exit(1)
if (!cardBgTokensCovered || !semanticNotCard || !cardChatArea || !cardOffNoOverride || !composerInputOpacity || !composerInputFallback || !composerAlwaysWallpaper) process.exit(1)
if (cardBgCount !== 23 || cardHoverCount !== 2 || !result.cardColorNotFixedWhite || !cardExtras || !cardPaddingTight || !cardPaddingScaled) process.exit(1)
if (!result.imageHasImageUrl || !result.imageHasNoFrameTransparency || !result.videoUsesFrameTransparency || !result.videoOmitsImageCss || !result.legacyEmptyUsesVideo) process.exit(1)
if (!masterOff || !headerOffUsesSolid || !headerOnHasWallpaper || !layerTogglesIgnored) process.exit(1)
