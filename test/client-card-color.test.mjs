const loaded = []
globalThis.window = { __ModuleLoader__: { load(def) { loaded.push(def) } }, location: { reload() {} }, innerWidth: 432, innerHeight: 960, addEventListener() {}, removeEventListener() {} }
globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  hidden: false,
  createElement: () => ({ getContext: () => null, toDataURL: () => '' }),
  addEventListener() {}, removeEventListener() {},
}
await import(new URL('../client.js', import.meta.url).href + '?t=' + Date.now())
const def = loaded[0]
const React = {
  Fragment: 'Fragment',
  createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) } },
  useState(v) { return [typeof v === 'function' ? v() : v, () => {}] },
  useRef(v) { return { current: v } },
  useEffect() {},
}
const plugin = def.factory((name) => name === 'react' ? React : name === 'react-dom' ? { createPortal: (x) => x } : null)
const captured = {}
const snapshot = { status: 'ready', writable: true, value: {
  assistantCardEnabled: true,
  assistantCardOpacity: 0.5,
  assistantCardColor: '#ff0000',
  textPrimary: '#0F1115',
  textSecondary: '#61666B',
  wallpaperOn: true,
} }
plugin.apply({
  effect(fn) { fn() },
  locale: { register() { return () => {} }, bind() { return (key) => key } },
  configForms: { get() { return { getSnapshot: () => snapshot, subscribe: () => () => {} } } },
  slots: { inject(name, fn) { fn() }, register(meta, component) { captured[`${meta.name}:${meta.id}`] = component; return () => {} } },
})
function walk(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) { for (const n of node) walk(n, out); return out }
  out.push(node)
  for (const c of node.children || []) walk(c, out)
  return out
}
const tree = walk(captured['settings.section:chat-canvas']())
const colorFields = tree.filter((n) => typeof n.type === 'function' && n.props?.label === 'assistantCardColor')
const cardPreviewStage = tree.find((n) => n.props?.className === 'ba-card-preview__stage')
const previewCards = walk(cardPreviewStage).filter((n) => typeof n.props?.className === 'string' && n.props.className.split(' ').includes('ba-preview-guide__card'))
const backgrounds = [...new Set(previewCards.map((n) => n.props?.style?.background))]
const hasColorLabel = tree.some((n) => (n.children || []).includes('assistantCardColor'))
const hasHint = tree.some((n) => (n.children || []).includes('assistantCardColorHint'))
console.log({ colorFields: colorFields.length, hasColorLabel, hasHint, previewCardCount: previewCards.length, backgrounds })
if (colorFields.length !== 1 || !hasColorLabel || !hasHint || previewCards.length !== 3) process.exit(1)
if (backgrounds.length !== 1 || backgrounds[0] !== 'rgba(255,0,0,0.5)') process.exit(1)
