const mod = await import(new URL('../index.js', import.meta.url).href)
const values = {
  textPrimary: '#112233', textSecondary: '#445566', textTertiary: '#778899', textCaption: '#AABBCC', textDimmed: '#DDEEFF', linkColor: '#AB12CD', textOnColor: '#FFFFFF',
  wallpaperImage: '', wallpaperSource: '', splashImage: '', splashSource: '',
  splashOffsetX: 0, splashOffsetY: 0, splashScale: 1, splashRotation: 0, splashBlurBase: false, splashBlurImage: '',
  wallpaperOffsetX: 0, wallpaperOffsetY: 0, wallpaperScale: 1, wallpaperRotation: 0, wallpaperBlurBase: false, wallpaperBlurImage: '',
  maskTopEnabled: true, maskColor: '#ffffff', maskColorDark: '#000000', maskIntensity: 0.6, maskExtent: 96,
  wallpaperOn: true, wallChat: true, wallHeader: true, wallComposer: true,
  assistantCardEnabled: true, assistantCardOpacity: 0.5, reasoningCardEnabled: true, reasoningCardOpacity: 0.55,
}
const config = new Proxy({}, { get: (_, key) => ({ get: () => values[key] }) })
const handlers = {}
mod.apply({ get: (n) => n === 'webServer' ? { register: (o) => { handlers.route = o; return () => {} } } : undefined, effect: (f) => f(), on: (e, f) => { handlers[e] = f } }, config)
const table = []; handlers['webserver/index-inject'](table)
const css = table.map((x) => x.text || '').join('\n')
const checks = {
  secondary: /--dsw-alias-label-secondary: #445566 !important;/.test(css),
  tertiary: /--dsw-alias-label-tertiary: #445566 !important;/.test(css),
  captionMerged: /--dsw-alias-label-caption: #445566 !important;/.test(css),
  dimmedMerged: /--dsw-alias-label-dimmed: #445566 !important;/.test(css),
  quaternaryMerged: /--dsw-alias-label-quaternary: #445566 !important;/.test(css),
  primaryDimmed: /--dsw-alias-label-primary-dimmed: #112233 !important;/.test(css),
  link: /--dsw-alias-link: #AB12CD !important;/.test(css),
  captionOldGone: !css.includes('#AABBCC'),
  refChipRule: /\[data-composer-seat\] \[class\*="_reference"\]:not\(\[class\*="_invalid"\]\)/.test(css) && /\[data-chat-flow\] \[class\*="_refChip"\]/.test(css),
  folderRule: /\[class\*="_folderActive"\]/.test(css),
  changedFiles: /\[data-changed-files\]/.test(css),
}
console.log(checks)
if (!Object.values(checks).every(Boolean)) process.exit(1)
