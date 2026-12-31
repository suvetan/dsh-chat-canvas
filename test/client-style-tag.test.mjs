const loaded = []
const appended = []
globalThis.window = {
  __ModuleLoader__: { load(def) { loaded.push(def) } },
  location: { reload() {} },
  innerWidth: 1600,
  innerHeight: 900,
  addEventListener() {},
  removeEventListener() {},
}
globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  hidden: false,
  head: { appendChild(el) { appended.push(el) } },
  createElement(tag) {
    if (tag === 'style') {
      return {
        tagName: 'STYLE',
        attrs: {},
        textContent: '',
        setAttribute(name, value) { this.attrs[name] = value },
      }
    }
    return { getContext: () => null, toDataURL: () => '' }
  },
  addEventListener() {},
  removeEventListener() {},
}
globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => '.css{content:"dsh-chat-canvas"}' })
await import(new URL('../client.js', import.meta.url).href + '?t=' + Date.now())
const def = loaded[0]
const React = { Fragment: 'Fragment', createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat(Infinity) } }, useState(v) { return [typeof v === 'function' ? v() : v, () => {}] }, useRef(v) { return { current: v } }, useEffect() {} }
const plugin = def.factory((name) => name === 'react' ? React : name === 'react-dom' ? { createPortal: (x) => x } : null)
plugin.apply({
  effect(fn) { fn() },
  locale: { register() { return () => {} }, bind() { return (key) => key } },
  configForms: { get() { return { getSnapshot: () => ({ status: 'ready', writable: true, value: {} }), subscribe: () => () => {} } } },
  slots: { inject(name, fn) { fn() }, register() { return () => {} } },
})
await new Promise((resolve) => setTimeout(resolve, 20))
const style = appended[0]
console.log({ created: appended.length, marker: style?.attrs?.['data-chat-canvas-style'] !== undefined, hasCss: (style?.textContent || '').includes('dsh-chat-canvas') })
if (appended.length !== 1 || style.attrs['data-chat-canvas-style'] === undefined || !style.textContent.includes('dsh-chat-canvas')) process.exit(1)
