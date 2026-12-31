import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = process.env.DSH_HOME || join(tmpdir(), 'dsh-chat-canvas-snapshot-home')
process.env.DSH_HOME = home
const mediaDir = join(home, 'plugin-data', 'chat-canvas')
mkdirSync(mediaDir, { recursive: true })
const fixed = new Date('2026-01-01T00:00:00Z')
for (const name of ['saved-image.png', 'blur.png', 'saved-video.mp4', 'splash.png', 'splash-blur.png']) {
  const full = join(mediaDir, name)
  writeFileSync(full, 'snapshot-fixture')
  utimesSync(full, fixed, fixed)
}

const mod = await import('../index.js?v=' + Date.now())
const base = Object.fromEntries(Object.entries(mod.Config.dict).map(([key, field]) => [key, field.meta?.default]))
const configFor = (overrides) => {
  const values = { ...base, ...overrides }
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

const scenarios = {
  defaults: {},
  image: {
    wallpaperMedia: 'image', wallpaperImage: 'saved-image.png', wallpaperSource: 'saved-image.png',
    wallpaperBlurBase: true, wallpaperBlurImage: 'blur.png',
    wallpaperOffsetX: 0.12, wallpaperOffsetY: -0.34, wallpaperScale: 1.2, wallpaperRotation: 33.5,
    maskTopEnabled: true, maskColor: '#ffeedd', maskIntensity: 0.6, maskExtent: 96,
  },
  video: {
    wallpaperMedia: 'video', wallpaperVideo: 'saved-video.mp4', wallpaperImage: 'saved-image.png',
    wallpaperBlurBase: true, wallpaperBlurImage: 'blur.png',
    wallpaperVideoScale: 0.77, wallpaperVideoRotation: 340, wallpaperVideoOffsetX: -0.07, wallpaperVideoOffsetY: 0.01,
    wallpaperVideoBackdropFrame: true, wallpaperVideoBackdropColor: '#000000',
  },
  splash: {
    splashImage: 'splash.png', splashSource: 'splash.png', splashBlurBase: true, splashBlurImage: 'splash-blur.png',
    splashOffsetX: 0.1, splashOffsetY: 0.2, splashScale: 0.9, splashRotation: 359,
  },
  textCard: {
    uiColor: '#123456', textPrimary: '#AB12CD', textSecondary: '#12AB34', linkColor: '#3366FF', textOnColor: '#FFF0AA',
    assistantCardEnabled: true, assistantCardOpacity: 0.5, assistantCardColor: '#ff0000',
  },
  lightMain: {
    uiColor: '#FFFFFF', assistantCardOpacity: 0.7, assistantCardColor: '#202020',
  },
  cardOff: {
    assistantCardEnabled: false, wallpaperMedia: 'image', wallpaperImage: 'saved-image.png',
    wallpaperBlurBase: true, wallpaperBlurImage: 'blur.png',
  },
  layersOff: {
    wallpaperMedia: 'image', wallpaperImage: 'saved-image.png',
    wallChat: false, wallHeader: false, maskTopEnabled: false,
  },
}

const actual = {}
for (const [name, overrides] of Object.entries(scenarios)) actual[name] = cssFor(overrides)
const baselinePath = new URL('./css-snapshot.json', import.meta.url)
const update = process.argv.includes('--update')

if (update) {
  writeFileSync(baselinePath, JSON.stringify(actual, null, 2) + '\n')
  console.log('snapshot updated:', Object.fromEntries(Object.entries(actual).map(([name, css]) => [name, css.length])))
} else {
  const expected = JSON.parse(readFileSync(baselinePath, 'utf8'))
  const names = new Set([...Object.keys(expected), ...Object.keys(actual)])
  const problems = []
  for (const name of names) {
    if (!(name in expected)) { problems.push(`${name}: unexpected scenario`); continue }
    if (!(name in actual)) { problems.push(`${name}: missing scenario`); continue }
    if (expected[name] === actual[name]) continue
    let at = 0
    const limit = Math.min(expected[name].length, actual[name].length)
    while (at < limit && expected[name][at] === actual[name][at]) at += 1
    problems.push(`${name}: CSS differs at char ${at}\n  expected: ${JSON.stringify(expected[name].slice(at, at + 160))}\n  actual:   ${JSON.stringify(actual[name].slice(at, at + 160))}`)
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('snapshot ok:', Object.fromEntries(Object.entries(actual).map(([name, css]) => [name, css.length])))
}
console.log('sha256', createHash('sha256').update(Object.values(actual).join('\n')).digest('hex'))
