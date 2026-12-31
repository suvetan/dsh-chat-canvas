const loaded = []
globalThis.window = {
  __ModuleLoader__: { load(def) { loaded.push(def) } },
  location: { reload() {} },
  innerWidth: 432,
  innerHeight: 960,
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
const calls = []
const snapshot = { status: 'ready', writable: true, value: {
  textPrimary: '#123456',
  wallpaperVideo: 'video.mp4',
  assistantCardOpacity: 0.5,
  wallpaperOn: true,
  wallpaperMedia: 'video',
} }
plugin.apply({
  effect(fn) { fn() },
  locale: { register() { return () => {} }, bind() { return (key) => key } },
  configForms: {
    get() {
      return {
        getSnapshot: () => snapshot,
        subscribe: () => () => {},
        set: async (key, value) => { calls.push(['set', key, value]); snapshot.value[key] = value; return true },
        unset: async (key) => {
          calls.push(['unset', key])
          delete snapshot.value[key]
          return true
        },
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
const buttonByText = (tree, text) => tree.find((n) => n.type === 'button' && (n.children || []).includes(text))
const buttonByAria = (tree, label) => tree.find((n) => n.type === 'button' && n.props['aria-label'] === label)

let tree = render()
const itemReset = buttonByAria(tree, 'resetItem textPrimary')
if (!itemReset || itemReset.props.disabled) throw new Error('missing enabled item reset')
calls.length = 0
itemReset.props.onClick()
if (calls.length !== 0) throw new Error('item reset must wait for confirmation')
tree = render()
if (!hasText(tree, 'resetConfirmTitle')) throw new Error('item confirm dialog missing')
if (!hasText(tree, 'resetConfirmItem')) throw new Error('item confirm text missing')
const confirmItem = buttonByText(tree, 'resetConfirmAction')
if (!confirmItem) throw new Error('missing item confirm button')
await confirmItem.props.onClick()
await new Promise((resolve) => setTimeout(resolve, 30))
if (snapshot.value.textPrimary !== '#0F1115') throw new Error('item reset did not apply after confirm')
if (!calls.some(([op, key]) => op === 'set' && key === 'textPrimary')) throw new Error('item reset did not persist')

// 全部重置：取消不生效
tree = render()
calls.length = 0
buttonByText(tree, 'reset').props.onClick()
if (calls.length !== 0) throw new Error('reset all must wait for confirmation')
tree = render()
if (!hasText(tree, 'resetConfirmAll')) throw new Error('reset-all confirm text missing')
buttonByText(tree, 'cancel').props.onClick()
tree = render()
if (snapshot.value.wallpaperVideo !== 'video.mp4') throw new Error('cancel must not reset')
if (calls.length !== 0) throw new Error('cancel must not persist')

// 全部重置：确认后执行
buttonByText(tree, 'reset').props.onClick()
tree = render()
const confirmAll = buttonByText(tree, 'resetConfirmAction')
await confirmAll.props.onClick()
await new Promise((resolve) => setTimeout(resolve, 30))
if (calls.some(([op]) => op === 'set')) throw new Error('reset all should unset, not set')
if (snapshot.value.wallpaperVideo !== undefined) throw new Error('reset all did not clear wallpaperVideo')
if (!calls.some(([op, key]) => op === 'unset' && key === 'wallpaperVideo')) throw new Error('reset all did not unset wallpaperVideo')
if (!calls.some(([op, key]) => op === 'unset' && key === 'assistantCardOpacity')) throw new Error('reset all did not unset assistantCardOpacity')
console.log({ itemResetConfirmed: true, resetAllConfirmed: true, calls: calls.map(([op, key]) => op + ':' + key) })
