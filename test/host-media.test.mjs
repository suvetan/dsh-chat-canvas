const mod = await import(new URL('../index.js', import.meta.url).href + '?v=' + Date.now())
const base = {
  textPrimary: '#0F1115', textSecondary: '#61666B', linkColor: '#4176E6', textOnColor: '#FFFFFF',
  wallpaperImage: '', wallpaperSource: '', wallpaperMedia: '', wallpaperVideo: '',
  wallpaperVideoScale: 1, wallpaperVideoRotation: 0, wallpaperVideoOffsetX: 0, wallpaperVideoOffsetY: 0,
  wallpaperVideoBackdropFrame: true, wallpaperVideoBackdropColor: '#000000',
  splashImage: '', splashSource: '', splashOffsetX: 0, splashOffsetY: 0, splashScale: 1, splashRotation: 0, splashBlurBase: false, splashBlurImage: '',
  wallpaperOffsetX: 0, wallpaperOffsetY: 0, wallpaperScale: 1, wallpaperRotation: 0, wallpaperBlurBase: false, wallpaperBlurImage: '',
  maskTopEnabled: true, maskColor: '#ffffff', maskColorDark: '#000000', uiColor: '#0F1115', maskIntensity: 0.6, maskExtent: 96,
  wallpaperOn: true, wallChat: true, wallHeader: true, wallComposer: true,
  assistantCardEnabled: true, assistantCardOpacity: 0.82, assistantCardColor: '#FFFFFF', reasoningCardEnabled: true, reasoningCardOpacity: 0.55,
}
const configFor = (overrides) => {
  const values = { ...base, wallpaperOn: true, wallpaperImage: 'saved-image.png', wallpaperVideo: 'saved-video.mp4', ...overrides }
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
const imageCss = cssFor({ wallpaperMedia: 'image' })
const videoCss = cssFor({ wallpaperMedia: 'video' })
const emptyCss = cssFor({ wallpaperMedia: '' })
const noImageCss = cssFor({ wallpaperMedia: 'image', wallpaperImage: '' })
const frameSelector = '[class$="_frame"]:has(> [data-shell-overlay])'
const result = {
  imageHasImageUrl: imageCss.includes('saved-image.png'),
  imageHasNoFrameTransparency: !imageCss.includes(frameSelector),
  videoUsesFrameTransparency: videoCss.includes(frameSelector),
  videoOmitsImageCss: !videoCss.includes('saved-image.png"'),
  legacyEmptyUsesVideo: emptyCss.includes(frameSelector),
  imageModeWithoutImageFallsBackToVideo: noImageCss.includes(frameSelector) ? true : null,
}
console.log(result)
if (!result.imageHasImageUrl || !result.imageHasNoFrameTransparency || !result.videoUsesFrameTransparency || !result.videoOmitsImageCss || !result.legacyEmptyUsesVideo) process.exit(1)
