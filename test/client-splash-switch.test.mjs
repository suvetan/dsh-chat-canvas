const MODULE_URL = new URL('../client.js', import.meta.url).href
const MARKER = 'dsh-chat-canvas'

function find(node, predicate) {
  if (!node || typeof node !== 'object') return null
  if (predicate(node)) return node
  for (const child of node.children || []) {
    const found = find(child, predicate)
    if (found) return found
  }
  return null
}

async function createHarness(splashOnEnter) {
  let phase = 'chat'
  const observers = []
  const loaded = []
  const captured = {}
  let hookCursor = 0
  let refCursor = 0
  let effectCursor = 0
  let cells = []
  let refs = []
  let effectSlots = []
  let pendingEffects = []
  let dirty = false
  let subscriber = null

  const snapshot = {
    status: 'ready',
    writable: true,
    value: {
      wallpaperImage: 'saved-image.png',
      splashImage: 'splash.png',
      wallpaperOn: true,
      splashOnEnter,
    },
  }

  globalThis.window = {
    __ModuleLoader__: { load(def) { loaded.push(def) } },
    location: { reload() {} },
    innerWidth: 1600,
    innerHeight: 900,
    addEventListener() {},
    removeEventListener() {},
  }

  const conversation = {
    getAttribute: (name) => (name === 'data-content-phase' ? phase : null),
  }
  const styleEl = { textContent: MARKER }
  globalThis.document = {
    documentElement: { hasAttribute: () => false },
    querySelectorAll: (selector) => (selector === 'style' ? [styleEl] : []),
    querySelector: (selector) => (selector === '[data-conversation-content]' ? conversation : null),
    head: { appendChild() {} },
    body: {},
    createElement: () => ({ getContext: () => null, toDataURL: () => '', setAttribute() {} }),
    addEventListener() {},
    removeEventListener() {},
    hidden: false,
  }
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    text: async () => `.css{content:"${MARKER}"}`,
  })
  globalThis.MutationObserver = class {
    constructor(callback) {
      this.callback = callback
      observers.push(this)
    }
    observe() {}
    disconnect() {}
  }
  globalThis.requestAnimationFrame = (fn) => {
    fn()
    return 1
  }
  globalThis.cancelAnimationFrame = () => {}

  const React = {
    Fragment: 'Fragment',
    createElement(type, props, ...children) {
      return { type, props: props || {}, children: children.flat(Infinity) }
    },
    useState(init) {
      const i = hookCursor++
      if (!(i in cells)) cells[i] = typeof init === 'function' ? init() : init
      const set = (next) => {
        const value = typeof next === 'function' ? next(cells[i]) : next
        if (!Object.is(value, cells[i])) {
          cells[i] = value
          dirty = true
        }
      }
      return [cells[i], set]
    },
    useRef(init) {
      const i = refCursor++
      if (!(i in refs)) refs[i] = { current: init }
      return refs[i]
    },
    useEffect(fn, deps) {
      const i = effectCursor++
      const previous = effectSlots[i]
      const changed = !previous
        || !deps
        || previous.deps.length !== deps.length
        || deps.some((value, index) => !Object.is(value, previous.deps[index]))
      if (changed) pendingEffects.push({ i, fn, deps })
    },
  }

  await import(MODULE_URL + '?t=' + Date.now() + Math.random())
  const def = loaded[loaded.length - 1]
  const plugin = def.factory((name) => {
    if (name === 'react') return React
    if (name === 'react-dom') return { createPortal: (node) => node }
    throw new Error('unknown require ' + name)
  })
  plugin.apply({
    effect(fn) { fn() },
    locale: { register() { return () => {} }, bind() { return (key) => key } },
    configForms: {
      get() {
        return {
          getSnapshot: () => snapshot,
          subscribe(callback) {
            subscriber = callback
            return () => { subscriber = null }
          },
          set: async () => true,
        }
      },
    },
    slots: {
      inject(name, fn) { fn() },
      register(meta, component) {
        captured[`${meta.name}:${meta.id}`] = component
        return () => {}
      },
    },
  })

  const component = captured['shell.overlay:chat-canvas.splash']
  if (!component) throw new Error('splash overlay was not registered')

  function render() {
    for (let pass = 0; pass < 20; pass++) {
      dirty = false
      hookCursor = 0
      refCursor = 0
      effectCursor = 0
      pendingEffects = []
      const tree = component()
      for (const effect of pendingEffects) {
        const previous = effectSlots[effect.i]
        if (previous && previous.cleanup) previous.cleanup()
        const cleanup = effect.fn()
        effectSlots[effect.i] = {
          deps: effect.deps,
          cleanup: typeof cleanup === 'function' ? cleanup : null,
        }
      }
      if (!dirty) return tree
    }
    throw new Error('render loop did not settle')
  }

  function setPhase(next) {
    phase = next
    const observer = observers[observers.length - 1]
    if (!observer) throw new Error('conversation observer was not installed')
    observer.callback()
  }

  return {
    render,
    setPhase,
    hasVisibleOverlay: () => Boolean(find(render(), (node) => node.props?.className === 'ba-splash')),
    dismiss: () => {
      const overlay = find(render(), (node) => node.props?.className === 'ba-splash')
      if (!overlay) throw new Error('splash overlay is not visible')
      overlay.props.onClick({ stopPropagation() {} })
    },
    notifyConfigChange: () => subscriber && subscriber(),
  }
}

const off = await createHarness(false)
if (off.hasVisibleOverlay()) throw new Error('entry splash should be off when the switch is off')
off.setPhase('hero')
if (off.hasVisibleOverlay()) throw new Error('new-session splash must also be off when the switch is off')

const on = await createHarness(true)
if (!on.hasVisibleOverlay()) throw new Error('entry splash should show when the switch is on')
on.dismiss()
if (on.hasVisibleOverlay()) throw new Error('splash should dismiss after a tap')
on.setPhase('hero')
if (!on.hasVisibleOverlay()) throw new Error('new-session splash should still show when the switch is on')

console.log({ splashEntryOff: true, splashNewSessionOff: true, splashOnStillWorks: true })
