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
  dialogColor: '#ABCDEF',
  dialogTextColor: '#123456',
  uiBg: '',
  uiCard: '',
  uiBorder: '',
  uiHover: '',
  uiSelected: '',
  composerOpacity: 0.82,
  assistantCardPaddingScale: 1,
  wallpaperOn: false,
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
const styles = (tree) => tree.filter((n) => n.type === 'style').map((n) => (n.children || []).join(''))
const fieldByLabel = (tree, label) => tree.filter((n) => typeof n.type === 'function' && n.props?.label === label)
let tree = render()
const oldFields = tree.filter((n) => typeof n.type === 'function' && (n.props?.label === 'dialogColor' || n.props?.label === 'dialogTextColor'))
const textFields = {
  textPrimary: fieldByLabel(tree, 'textPrimary'),
  textSecondary: fieldByLabel(tree, 'textSecondary'),
  linkColor: fieldByLabel(tree, 'linkColor'),
  textOnColor: fieldByLabel(tree, 'textOnColor'),
}
const dynamic = styles(tree).filter((css) => css.includes('--ba-bg:#FFFFFF !important'))
if (!hasText(tree, 'uiPaletteTitle') || !hasText(tree, 'uiPaletteHint')) throw new Error('missing page color labels')
if (fieldByLabel(tree, 'uiColor').length !== 0) throw new Error('the main color field should be gone')
if (!hasText(tree, 'fontColorsHint')) throw new Error('missing font colors intro')
if (hasText(tree, 'uiTiersTitle') || hasText(tree, 'uiTiersToggle') || hasText(tree, 'uiSchemeUsingLight') || hasText(tree, 'uiSchemeUsingDark') || hasText(tree, 'uiMainDefaultLight') || hasText(tree, 'uiMainDefaultDark')) throw new Error('old scheme labels should be gone')
if (tree.some((n) => n.type === 'details' && n.props?.className === 'ba-theme-settings__tiers-details')) throw new Error('page colors should be shown directly, not collapsible')
if (oldFields.length !== 0) throw new Error('old dialog color fields should be gone')
if (Object.values(textFields).some((fields) => fields.length !== 1)) throw new Error('expected four text color fields (primary/secondary/link/on-color)')
if (!hasText(tree, 'textOnColor') || !hasText(tree, 'textOnColorHint')) throw new Error('missing on-color text field labels')
if (hasText(tree, 'wallComposer') || hasText(tree, 'wallComposerHint')) throw new Error('the old composer wallpaper toggle should be gone')
const cardSectionIndex = tree.findIndex((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-card')
const paletteSectionIndex = tree.findIndex((n) => n.type === 'section' && n.props?.['aria-labelledby'] === 'ba-theme-palette')
const composerIndex = tree.findIndex((n) => n.type === 'input' && n.props?.['aria-label'] === 'composerOpacity')
const composerInput = composerIndex >= 0 ? tree[composerIndex] : null
if (!composerInput) throw new Error('missing composer opacity slider')
if (composerInput.props.type !== 'range' || composerInput.props.value !== 0.82) throw new Error('composer opacity slider should default to 82%')
if (!(cardSectionIndex >= 0 && paletteSectionIndex > cardSectionIndex && composerIndex > cardSectionIndex && composerIndex < paletteSectionIndex)) throw new Error('composer opacity should sit in the text-background section')
if (!hasText(tree, 'composerOpacityHint') || !tree.some((n) => (n.children || []).some((c) => typeof c === 'string' && c.startsWith('composerOpacity ')))) throw new Error('missing composer opacity labels')
const switchIndex = tree.findIndex((n) => n.props?.['aria-label'] === 'assistantCardEnabled')
const previewIndex = tree.findIndex((n) => n.props?.className === 'ba-card-preview__stage')
const spacingIndex = tree.findIndex((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardPaddingScale')
const opacityIndex = tree.findIndex((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardOpacity')
if (!(switchIndex >= 0 && switchIndex < previewIndex && previewIndex < spacingIndex && spacingIndex < opacityIndex)) throw new Error('expected order: text-background switch, preview, spacing, opacity')
composerInput.props.onChange({ target: { value: '0.5' } })
tree = render()
const updatedComposer = tree.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'composerOpacity')
if (updatedComposer?.props?.value !== 0.5) throw new Error('composer opacity slider should update')
const paddingInput = tree.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardPaddingScale')
if (!paddingInput) throw new Error('missing vertical spacing slider')
if (paddingInput.props.min !== 0 || paddingInput.props.max !== 2 || paddingInput.props.value !== 1) throw new Error('vertical spacing should default to 100% within 0-200%')
const paddingIndex = tree.indexOf(paddingInput)
if (!(paddingIndex > cardSectionIndex && paddingIndex < paletteSectionIndex)) throw new Error('vertical spacing should sit in the text-background section')
if (!hasText(tree, 'assistantCardPaddingScaleHint') || !tree.some((n) => (n.children || []).some((c) => typeof c === 'string' && c.startsWith('assistantCardPaddingScale ')))) throw new Error('missing vertical spacing labels')
paddingInput.props.onChange({ target: { value: '2' } })
tree = render()
const updatedPadding = tree.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardPaddingScale')
if (updatedPadding?.props?.value !== 2) throw new Error('vertical spacing slider should update')
const previewStage = tree.find((n) => n.props?.className === 'ba-card-preview__stage')
if (previewStage?.props?.style?.['--ba-card-pad-scale'] !== '2') throw new Error('preview should reflect vertical spacing')
const clientCss = styles(tree).find((css) => css.includes('.ba-card-preview__stage{'))
if (!clientCss?.includes('.ba-card-preview__stage{display:flex;align-items:flex-start') || !clientCss.includes('box-sizing:border-box;height:190px;')) throw new Error('preview stage should have a fixed height and top-aligned cards')
if (!clientCss.includes('.ba-preview-guide__card--user{align-self:flex-end;max-width:72%;border-radius:14px;padding:calc(10px * var(--ba-card-pad-scale,1)) 12px}')) throw new Error('user preview should follow vertical spacing')
const opacityInput = tree.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardOpacity')
if (!opacityInput) throw new Error('missing opacity slider')
opacityInput.props.onChange({ target: { value: '0' } })
tree = render()
const cardPreviewStageAtZero = tree.find((n) => n.props?.className === 'ba-card-preview__stage')
const previewCardsAtZero = walk(cardPreviewStageAtZero).filter((n) => typeof n.props?.className === 'string' && n.props.className.split(' ').includes('ba-preview-guide__card'))
if (previewCardsAtZero.length !== 3) throw new Error('preview text cards should remain at zero opacity')
if (!previewCardsAtZero.every((n) => n.props.style?.background === 'transparent' && n.props.style?.borderColor === 'transparent' && n.props.style?.boxShadow === 'none')) throw new Error('zero opacity should hide only the preview background')
if (!hasText(tree, 'userPreviewText') || !hasText(tree, 'cardPreviewText')) throw new Error('preview text should remain visible at zero opacity')
tree.find((n) => n.type === 'input' && n.props?.['aria-label'] === 'assistantCardOpacity').props.onChange({ target: { value: '0.82' } })
tree = render()
if (dynamic.length !== 1) throw new Error('expected one dynamic plugin palette style')
if (!dynamic[0].includes('--ba-bg:#FFFFFF !important')) throw new Error('light scheme dialog should have a white background: ' + dynamic[0])
if (!dynamic[0].includes('--ba-field:#F5F5F6 !important')) throw new Error('light scheme dialog should use the card preset: ' + dynamic[0])
if (!dynamic[0].includes('--ba-line:#DDDEDE !important')) throw new Error('light scheme dialog should use the border preset: ' + dynamic[0])
if (dynamic[0].includes('--ba-bg:#151517 !important')) throw new Error('light scheme should not use the dark scheme background')
if (!dynamic[0].includes('--ba-ink:#FF0000 !important')) throw new Error('plugin dialog ink should follow primary text: ' + dynamic[0])
if (!dynamic[0].includes('--ba-muted:#00AA00 !important')) throw new Error('plugin dialog muted should follow secondary text: ' + dynamic[0])
if (!dynamic[0].includes('--ba-accent-ink:#FFFF00 !important')) throw new Error('plugin dialog accent ink should follow on-color text: ' + dynamic[0])
if (!dynamic[0].includes('--ba-danger:#00AA00 !important')) throw new Error('plugin dialog danger text should follow secondary text: ' + dynamic[0])
if (dynamic[0].includes('--ba-ink:#123456')) throw new Error('main color must not be used for plugin dialog text')
const tierLabels = ['uiTierBg', 'uiTierCard', 'uiTierBorder', 'uiTierHover', 'uiTierSelected']
const removedTierLabels = ['uiTierMain', 'uiTierSecondary', 'uiTierTertiary', 'uiTierMuted', 'uiTierFaint', 'uiTierInverse']
const settingsRoot = tree.find((n) => n.props?.className === 'ba-theme-settings')
const contentNode = tree.find((n) => n.props?.className === 'ba-theme-settings__content')
if (!settingsRoot?.props?.ref) throw new Error('settings root should be the tab-switch scroll target')
if (contentNode?.props?.ref) throw new Error('content must not be the tab-switch scroll target')
if (!tierLabels.every((label) => hasText(tree, label))) throw new Error('missing derived tier labels')
if (!tierLabels.every((label) => hasText(tree, label + 'Hint'))) throw new Error('missing derived tier usage hints')
if (removedTierLabels.some((label) => hasText(tree, label))) throw new Error('text tiers should be removed from the derived preview')
const expectedTiers = ['#FFFFFF', '#F5F5F6', '#DDDEDE', '#F1F1F1', '#E7E7E8']
for (const [index, label] of tierLabels.entries()) {
  const field = fieldByLabel(tree, label)
  if (field.length !== 1) throw new Error('expected one field for ' + label)
  if (field[0].props.value !== expectedTiers[index]) throw new Error('unexpected light scheme tier color for ' + label + ': ' + field[0].props.value)
}

textFields.textOnColor[0].props.onChange('#FFEE00')
tree = render()
const tuned = styles(tree).filter((css) => css.includes('--ba-accent-ink:#FFEE00 !important'))
if (tuned.length !== 1) throw new Error('on-color text change should update the plugin dialog style')

textFields.linkColor[0].props.onChange('#00FF00')
tree = render()
const accentUpdated = styles(tree).find((css) => css.includes('--ba-accent:#00FF00 !important'))
if (!accentUpdated?.includes('--ba-accent:#00FF00 !important')) throw new Error('link color should drive the plugin dialog accent')
if (!accentUpdated.includes('--ba-bg:#FFFFFF !important')) throw new Error('page background should stay on the fixed default')
if (!accentUpdated.includes('--ba-field:#F5F5F6 !important')) throw new Error('page card should stay on the fixed default')
if (!accentUpdated.includes('--ba-ink:#FF0000 !important')) throw new Error('plugin dialog ink must follow primary text')
if (!accentUpdated.includes('--ba-accent-ink:#FFEE00 !important')) throw new Error('plugin dialog accent ink must follow on-color text')
for (const [index, label] of tierLabels.entries()) {
  const field = fieldByLabel(tree, label)
  if (field[0].props.value !== expectedTiers[index]) throw new Error('unexpected fixed default for ' + label + ': ' + field[0].props.value)
}

fieldByLabel(tree, 'uiTierCard')[0].props.onChange('#123456')
tree = render()
if (fieldByLabel(tree, 'uiTierCard')[0].props.value !== '#123456') throw new Error('card override should be shown')
const overridden = styles(tree).find((css) => css.includes('--ba-field:#123456 !important'))
if (!overridden) throw new Error('card override should update the plugin dialog field')

fieldByLabel(tree, 'uiTierBg')[0].props.onChange('#151517')
tree = render()
const bgOverridden = styles(tree).find((css) => css.includes('--ba-bg:#151517 !important'))
if (!bgOverridden) throw new Error('page background override should update the plugin dialog background')
if (!bgOverridden.includes('--ba-accent:#00FF00 !important')) throw new Error('link color should still drive the accent after a page color change')
if (fieldByLabel(tree, 'uiTierCard')[0].props.value !== '#123456') throw new Error('the card override should persist')

console.log({ mainColorFieldGone: true, pageColorDefaults: expectedTiers, pageOverride: true, linkColorAccent: true, textFields: Object.keys(textFields), pluginTextFollowsFontColors: true, tierFields: tierLabels.length })
