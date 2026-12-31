import fs from 'node:fs'
const loaded = []
globalThis.window = { __ModuleLoader__: { load(def) { loaded.push(def) } }, location: { reload() {} } }
globalThis.document = { querySelectorAll: () => [], querySelector: () => null }
await import(new URL('../client.js', import.meta.url).href + '?t=' + Date.now())
const def = loaded[0]
const React = {
  createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) } },
  useState(value) { return [typeof value === 'function' ? value() : value, () => {}] },
  useRef(value) { return { current: value } },
  useEffect() {},
}
const plugin = def.factory((name) => {
  if (name === 'react') return React
  if (name === 'react-dom') return { createPortal: (node) => node }
  throw new Error('unknown require ' + name)
})
const captured = {}
plugin.apply({
  effect(fn) { fn() },
  locale: { register() { return () => {} }, bind() { return (key) => key } },
  configForms: { get() { return { getSnapshot: () => ({ status: 'ready', writable: true, value: {} }), subscribe: () => () => {} } } },
  slots: { inject(name, fn) { fn() }, register(meta, component) { captured[meta.name] = component; return () => {} } },
})
const tree = captured['settings.section']()
function walk(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) { for (const n of node) walk(n, out); return out }
  out.push(node)
  for (const c of node.children || []) walk(c, out)
  return out
}
const nodes = walk(tree)
const byClass = (part) => nodes.filter((n) => typeof n.props?.className === 'string' && n.props.className.includes(part))
const resetButtons = byClass('ba-theme-settings__item-reset')
const resetLabels = resetButtons.map((n) => n.props['aria-label'])
console.log({ resetButtons: resetButtons.length, disabledAtDefaults: resetButtons.filter((n) => n.props.disabled).length })
console.log(resetLabels.join(' | '))
if (resetButtons.length !== 21) process.exit(1)
