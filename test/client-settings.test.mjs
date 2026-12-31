const loaded = []
globalThis.window = {
  __ModuleLoader__: { load(def) { loaded.push(def) } },
  location: { reload() {} },
  innerWidth: 1600,
  innerHeight: 900,
  addEventListener() {},
  removeEventListener() {},
}
const styleEl = { textContent: 'dsh-chat-canvas' }
globalThis.document = {
  querySelectorAll: () => [styleEl],
  querySelector: () => null,
  hidden: false,
  createElement: () => ({ getContext: () => null, toDataURL: () => '' }),
  addEventListener() {},
  removeEventListener() {},
}
globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => '.css{content:"dsh-chat-canvas"}' })
await import(new URL('../client.js', import.meta.url).href + '?t=' + Date.now())
const def = loaded[0]

const cells = []
const refs = []
let cursor = 0
let refCursor = 0
const React = {
  Fragment: 'Fragment',
  createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) } },
  useState(init) {
    const i = cursor++
    if (!(i in cells)) cells[i] = typeof init === 'function' ? init() : init
    return [cells[i], (next) => { cells[i] = typeof next === 'function' ? next(cells[i]) : next }]
  },
  useRef(init) {
    const i = refCursor++
    if (!(i in refs)) refs[i] = { current: init }
    return refs[i]
  },
  useEffect() {},
}
const plugin = def.factory((name) => {
  if (name === 'react') return React
  if (name === 'react-dom') return { createPortal: (node) => node }
  throw new Error('unknown require ' + name)
})
const captured = {}
const snapshot = { status: 'ready', writable: true, value: {
  textPrimary: '#FF0000',
  textSecondary: '#00AA00',
  linkColor: '#0000FF',
  textOnColor: '#FFFF00',
  uiColor: '#123456',
  uiBg: '',
  uiCard: '',
  uiBorder: '',
  uiHover: '',
  uiSelected: '',
  wallpaperImage: 'saved-image.png',
  splashImage: 'splash.png',
  wallpaperOn: true,
} }
plugin.apply({
  effect(fn) { fn() },
  locale: { register() { return () => {} }, bind() { return (key) => key } },
  configForms: {
    get() {
      return {
        getSnapshot: () => snapshot,
        subscribe: () => () => {},
        set: async (key, value) => { snapshot.value[key] = value; return true },
      }
    },
  },
  slots: {
    inject(name, fn) { fn() },
    register(meta, component) { captured[`${meta.name}:${meta.id}`] = component; return () => {} },
  },
})
const Settings = captured['settings.section:chat-canvas']
function render() {
  cursor = 0
  refCursor = 0
  return walk(Settings())
}
function walk(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) { for (const n of node) walk(n, out); return out }
  out.push(node)
  for (const c of node.children || []) walk(c, out)
  return out
}
const hasText = (tree, text) => tree.some((n) => (n.children || []).includes(text))
const byText = (tree, text) => tree.find((n) => n.type === 'button' && (n.children || []).includes(text))
const byLabel = (tree, label) => tree.find((n) => n.props?.['aria-label'] === label)
const byClass = (tree, value) => tree.filter((n) => typeof n.props?.className === 'string' && n.props.className.split(' ').includes(value))
const fieldByLabel = (tree, label) => tree.filter((n) => typeof n.type === 'function' && n.props?.label === label)

let tree = render()
const cssText = tree.filter((n) => n.type === 'style').map((n) => (n.children || []).join('')).join('\n')
if (hasText(tree, 'intro')) throw new Error('settings intro should be removed')
if (!hasText(tree, 'fontColorsHint')) throw new Error('missing font colors intro')
if (hasText(tree, 'layersTitle') || hasText(tree, 'wallChat') || hasText(tree, 'wallHeader')) throw new Error('removed wallpaper layer settings should be gone')
const maskSectionForPosition = tree.findIndex((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-mask')
const masterSwitchForPosition = byLabel(tree, 'wallpaperOn')
const headerSwitchForPosition = byLabel(tree, 'maskTopEnabled')
if (!masterSwitchForPosition || !(tree.indexOf(masterSwitchForPosition) > maskSectionForPosition && tree.indexOf(masterSwitchForPosition) < tree.indexOf(headerSwitchForPosition))) throw new Error('master switch should sit at the top of Display settings')
const iconComponent = captured['settings.section.icon:chat-canvas']
if (!iconComponent) throw new Error('missing settings section icon registration')
if (!walk(iconComponent({ size: 16, active: false })).some((n) => n.type === 'svg')) throw new Error('settings icon should render an svg')
if (!cssText.includes('.ba-theme-settings__nav-subitem{display:block;width:auto')) throw new Error('sidebar subitems should be auto width')
if (!cssText.includes('.ba-theme-settings__nav-item{display:block;width:auto;align-self:flex-start')) throw new Error('selected main item should hug its text')
if (!cssText.includes('.ba-theme-settings__nav-children{display:flex;flex-direction:row;flex-wrap:wrap')) throw new Error('sidebar children should be horizontal')
if (!cssText.includes('flex-direction:row;flex-wrap:wrap;align-items:flex-start;overflow-x:visible')) throw new Error('mobile sidebar should wrap instead of hiding items')
const navList = tree.find((n) => n.props?.className === 'ba-theme-settings__nav-list')
if (walk(navList).filter((n) => n.type === 'button').length !== 4) throw new Error('nav list should contain only the four main items')
if (walk(navList).some((n) => n.props?.className === 'ba-theme-settings__nav-children')) throw new Error('subitems must not be inside the main item list')
const fileInputs = tree.filter((n) => n.type === 'input' && n.props?.type === 'file')
if (fileInputs.length !== 2) throw new Error('expected two file inputs')
if (fileInputs.some((n) => n.props.multiple !== true)) throw new Error('file inputs need multiple for the album picker')
if (fileInputs.some((n) => 'accept' in n.props)) throw new Error('file inputs must not set accept')

// 1. 侧栏：四大项保留，只有当前主项展开其两个子项。
for (const key of ['wallpaperTabMain', 'wallpaperTabSplash']) {
  if (!hasText(tree, key)) throw new Error('missing sidebar subitem ' + key)
}
if (hasText(tree, 'colorTabText') || hasText(tree, 'colorTabPage')) throw new Error('inactive category children should be hidden')
if (!hasText(tree, 'navColors') || !hasText(tree, 'navCard') || !hasText(tree, 'navMask')) throw new Error('the four main categories should remain')
if (byText(tree, 'wallpaperTabSplash').props.onClick() !== undefined) throw new Error('unexpected return')
tree = render()
if (!hasText(tree, 'wallpaperTabSplash')) throw new Error('sidebar should remain after switching')
const mainSection = tree.find((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-image')
const splashSection = tree.find((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-splash')
if (mainSection?.props?.style?.display !== 'none') throw new Error('main wallpaper should hide on splash tab')
if (splashSection?.props?.style?.display === 'none') throw new Error('splash wallpaper should show on splash tab')
byText(tree, 'navColors').props.onClick()
tree = render()
if (!hasText(tree, 'colorTabText') || !hasText(tree, 'colorTabPage')) throw new Error('color children should show when the category is active')
if (hasText(tree, 'wallpaperTabMain')) throw new Error('wallpaper children should hide when another category is active')
byText(tree, 'colorTabPage').props.onClick()
tree = render()
const colorsSection = tree.find((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-colors')
const paletteSection = tree.find((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-palette')
if (colorsSection?.props?.style?.display === 'none') throw new Error('colors section should stay visible on page tab')
if (paletteSection?.props?.style?.display === 'none') throw new Error('page colors should show on page tab')
const textPanel = byClass(tree, 'ba-theme-settings__color-panel')[0]
if (textPanel?.props?.style?.display !== 'none') throw new Error('text color panel should hide on page tab')

// 2. 颜色输入只剩色盘：没有 HEX 输入框和对应样式。
if (tree.some((n) => n.props?.className === 'ba-theme-settings__hex')) throw new Error('hex input should be gone')
if (tree.some((n) => n.type === 'input' && n.props?.placeholder === '#RRGGBB')) throw new Error('hex placeholder should be gone')
if (tree.some((n) => (n.children || []).some((c) => typeof c === 'string' && c.includes('#RRGGBB')))) throw new Error('hex hint should be gone')

// 3. 字体颜色与页面颜色各有实际场景预览，并随颜色变化。
const chatStage = byClass(tree, 'ba-color-preview-stage')[0]
const pageStage = byClass(tree, 'ba-color-preview-stage')[1]
const pagePreview = byClass(tree, 'ba-page-preview')[0]
if (!chatStage || !pageStage || !pagePreview) throw new Error('missing color previews')
if (!chatStage.props.style.backgroundImage?.includes('saved-image.png')) throw new Error('font preview should use the current wallpaper')
if (!pageStage.props.style.backgroundImage?.includes('saved-image.png')) throw new Error('page preview should use the current wallpaper')
const chatPreviewCard = walk(chatStage).find((n) => typeof n.props?.className === 'string'
  && n.props.className.includes('ba-preview-guide__card')
  && n.props.style?.['--ba-card-ink'] === '#FF0000')
if (!chatPreviewCard) throw new Error('font preview should show primary text color')
if (pagePreview.props.style.background !== '#FFFFFF') throw new Error('page preview should use page background preset')
fieldByLabel(tree, 'textPrimary')[0].props.onChange('#112233')
tree = render()
if (!walk(byClass(tree, 'ba-color-preview-stage')[0]).some((n) => typeof n.props?.className === 'string'
  && n.props.className.includes('ba-preview-guide__card')
  && n.props.style?.['--ba-card-ink'] === '#112233')) throw new Error('font preview should update with text color')
fieldByLabel(tree, 'uiTierBg')[0].props.onChange('#ABCDEF')
tree = render()
if (byClass(tree, 'ba-page-preview')[0].props.style.background !== '#ABCDEF') throw new Error('page preview should update with ui background')

// 4. 模糊底设置位于对应预览图下方。
const mainPreviewIndex = tree.findIndex((n) => n.type === 'img' && n.props?.alt === 'imagePreview')
const mainBlurIndex = tree.findIndex((n) => n.props?.['aria-label'] === 'blurBase')
const splashPreviewIndex = tree.findIndex((n) => n.type === 'img' && n.props?.alt === 'splashPreview')
const splashBlurIndex = tree.findIndex((n) => n.props?.['aria-label'] === 'splashBlurBase')
if (!(mainPreviewIndex >= 0 && mainBlurIndex > mainPreviewIndex)) throw new Error('main blur setting should follow main preview')
if (!(splashPreviewIndex >= 0 && splashBlurIndex > splashPreviewIndex)) throw new Error('splash blur setting should follow splash preview')

// 5. 开屏页每次进入弹出开关。
const enterSwitch = byLabel(tree, 'splashOnEnter')
if (!enterSwitch || enterSwitch.props['aria-checked'] !== true) throw new Error('splash entry switch should default on')
enterSwitch.props.onClick()
tree = render()
if (byLabel(tree, 'splashOnEnter').props['aria-checked'] !== false) throw new Error('splash entry switch should update')

const headerSwitch = byLabel(tree, 'maskTopEnabled')
if (!headerSwitch || headerSwitch.props['aria-checked'] !== true) throw new Error('header wallpaper switch should default on')
headerSwitch.props.onClick()
tree = render()
if (fieldByLabel(tree, 'maskColor')[0].props.disabled !== true) throw new Error('mask color should disable when the header switch is off')
if (byLabel(tree, 'maskIntensity').props.disabled !== true) throw new Error('mask intensity should disable when the header switch is off')

const helpButton = tree.find((n) => n.type === 'button' && n.props?.['aria-label'] === 'help')
if (!helpButton) throw new Error('missing help button')
helpButton.props.onClick()
tree = render()
if (!byClass(tree, 'ba-info-dialog__panel').length) throw new Error('help dialog should open')
for (const key of ['helpTitle', 'helpIntro', 'helpWallpaper', 'helpCard', 'helpColors', 'helpDisplay', 'helpFooter']) {
  if (!hasText(tree, key)) throw new Error('missing help text ' + key)
}
const helpClose = tree.find((n) => n.type === 'button' && n.props?.['aria-label'] === 'helpClose')
if (!helpClose) throw new Error('missing help close button')
helpClose.props.onClick()
tree = render()
if (byClass(tree, 'ba-info-dialog__panel').length) throw new Error('help dialog should close')

console.log({ wallpaperSidebar: true, colorSidebar: true, noHex: true, livePreviews: true, blurBelowPreview: true, splashEntrySwitch: true, masterInDisplay: true, headerMaskMerged: true, helpDialog: true, settingsIcon: true })
