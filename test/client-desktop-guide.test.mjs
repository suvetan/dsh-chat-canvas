const loaded = []
globalThis.window = {
  __ModuleLoader__: { load(def) { loaded.push(def) } },
  location: { reload() {} },
  innerWidth: 1600,
  innerHeight: 900,
  addEventListener() {},
  removeEventListener() {},
  matchMedia: () => ({ matches: true }),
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
const React = { Fragment: 'Fragment', createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) } }, useState(v) { return [typeof v === 'function' ? v() : v, () => {}] }, useRef(v) { return { current: v } }, useEffect() {} }
const plugin = def.factory((name) => name === 'react' ? React : name === 'react-dom' ? { createPortal: (x) => x } : null)
const captured = {}
const snapshot = { status: 'ready', writable: true, value: { wallpaperImage: 'image.png', wallpaperSource: 'source.png', wallpaperMedia: 'image', wallpaperOn: true } }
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
function render() { return walk(captured['settings.section:chat-canvas']()) }
const guideNodes = (tree) => tree.filter((n) => typeof n.type === 'function' && n.props && typeof n.props.guide === 'object')
const hasText = (tree, text) => tree.some((n) => (n.children || []).includes(text))
const desktopTree = render()
const desktopGuides = guideNodes(desktopTree)
const desktop = {
  guides: desktopGuides.length,
  showFrame: desktopGuides.map((n) => n.props.showFrame),
  showBottom: desktopGuides.map((n) => n.props.showBottom),
  guideHint: hasText(desktopTree, 'guideHint'),
}
globalThis.window.matchMedia = () => ({ matches: false })
globalThis.window.innerWidth = 432
const mobileTree = render()
const mobileGuides = guideNodes(mobileTree)
const mobile = {
  guides: mobileGuides.length,
  showFrame: mobileGuides.map((n) => n.props.showFrame),
  showBottom: mobileGuides.map((n) => n.props.showBottom),
  guideHint: hasText(mobileTree, 'guideHint'),
}
console.log({ desktop, mobile })
if (desktop.guides < 1 || desktop.showFrame.some((v) => v !== false) || desktop.showBottom.some((v) => v !== false) || desktop.guideHint) process.exit(1)
if (mobile.guides < 1 || mobile.showFrame.some((v) => v !== true) || mobile.showBottom.some((v) => v !== true) || !mobile.guideHint) process.exit(1)
