import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable, Writable } from 'node:stream'

const home = mkdtempSync(join(tmpdir(), 'dsh-chat-canvas-route-'))
process.env.DSH_HOME = home
const mediaDir = join(home, 'plugin-data', 'chat-canvas')
mkdirSync(mediaDir, { recursive: true })
writeFileSync(join(mediaDir, 'keep.png'), 'KEEP')
writeFileSync(join(mediaDir, 'probe.png'), '0123456789')

const mod = await import(new URL('../index.js', import.meta.url).href + '?v=' + Date.now())

const configFor = (overrides = {}) => {
  const values = {
    wallpaperImage: 'keep.png', wallpaperSource: '', wallpaperVideo: '', wallpaperBlurImage: '',
    splashImage: '', splashSource: '', splashBlurImage: '',
    ...overrides,
  }
  return new Proxy({}, { get: (_, key) => ({ get: () => values[key] }) })
}

let handler = null
const ctx = {
  get: (name) => name === 'webServer'
    ? { register: (route) => { handler = route.handler; return () => {} } }
    : undefined,
  effect: (fn) => fn(),
  on: () => {},
}
mod.apply(ctx, configFor())
if (!handler) throw new Error('wallpaper route was not registered')

function makeRes() {
  const chunks = []
  const res = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(Buffer.from(chunk))
      callback()
    },
  })
  res.statusCode = 0
  res.headers = {}
  res.writeHead = (status, headers = {}) => {
    res.statusCode = status
    res.headers = headers
    return res
  }
  res.body = () => Buffer.concat(chunks).toString()
  return res
}

function makeReq(method, url, { headers = {}, body } = {}) {
  const content = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(body)]
  const req = Readable.from(content)
  req.method = method
  req.url = url
  req.headers = headers
  return req
}

async function call(method, url, options = {}) {
  const res = makeRes()
  const finished = new Promise((resolve) => {
    res.once('finish', resolve)
    res.once('error', resolve)
  })
  await handler(makeReq(method, url, options), res)
  await finished
  return res
}

const fail = (message) => { throw new Error(message) }
const expect = (condition, message) => { if (!condition) fail(message) }
const jsonOf = (res) => JSON.parse(res.body())
const mediaUrl = (name) => '/chat-canvas/wallpaper?name=' + encodeURIComponent(name)

try {
  // GET：正常响应、长缓存头、完整内容
  const full = await call('GET', mediaUrl('probe.png'))
  expect(full.statusCode === 200, 'GET should return 200')
  expect(full.headers['cache-control'] === 'private, max-age=31536000, immutable', 'GET should be long-cacheable')
  expect(String(full.headers['content-length']) === '10', 'GET should report content-length')
  expect(full.body() === '0123456789', 'GET should return file bytes')

  // 缓存头只作用于 GET/HEAD；JSON 响应（含 POST 上传）仍是 no-store
  const upload = await call('POST', mediaUrl('uploaded.png'), {
    headers: { 'content-type': 'image/png' },
    body: 'PNGDATA',
  })
  expect(upload.statusCode === 200, 'POST should return 200')
  expect(upload.headers['cache-control'] === 'no-store', 'POST response should stay no-store')
  expect(jsonOf(upload).value.name === 'uploaded.png', 'POST should return saved name')
  expect(readFileSync(join(mediaDir, 'uploaded.png'), 'utf8') === 'PNGDATA', 'POST should write body')

  // Range 请求：普通区间、开放结尾、后缀区间、越界
  const range = await call('GET', mediaUrl('probe.png'), { headers: { range: 'bytes=2-5' } })
  expect(range.statusCode === 206, 'Range should return 206')
  expect(range.headers['content-range'] === 'bytes 2-5/10', 'Range should report content-range')
  expect(String(range.headers['content-length']) === '4', 'Range should report content-length')
  expect(range.headers['accept-ranges'] === 'bytes', 'Range should keep accept-ranges')
  expect(range.body() === '2345', 'Range should return requested slice')

  const openEnd = await call('GET', mediaUrl('probe.png'), { headers: { range: 'bytes=8-' } })
  expect(openEnd.statusCode === 206 && openEnd.body() === '89', 'open-ended range should work')

  const suffix = await call('GET', mediaUrl('probe.png'), { headers: { range: 'bytes=-3' } })
  expect(suffix.statusCode === 206 && suffix.body() === '789', 'suffix range should work')

  const beyond = await call('GET', mediaUrl('probe.png'), { headers: { range: 'bytes=99-' } })
  expect(beyond.statusCode === 416, 'out-of-range request should return 416')
  expect(beyond.headers['content-range'] === 'bytes */10', '416 should report total size')

  // 文件名清理：上传名带路径时只落在壁纸目录，DELETE 拒绝越权和空名字
  const traversalUpload = await call('POST', mediaUrl('../escaped.png'), {
    headers: { 'content-type': 'image/png' },
    body: 'ESCAPE',
  })
  expect(traversalUpload.statusCode === 200, 'path-ish upload name should still save')
  expect(existsSync(join(mediaDir, 'escaped.png')), 'upload should land inside wallpaper dir')
  expect(!existsSync(join(home, 'escaped.png')), 'upload must not escape wallpaper dir')

  const traversalDelete = await call('DELETE', mediaUrl('../escaped.png'))
  expect(traversalDelete.statusCode === 400, 'DELETE with path-ish name should be rejected')
  expect(existsSync(join(mediaDir, 'escaped.png')), 'rejected DELETE should not remove file')

  const unnamedDelete = await call('DELETE', '/chat-canvas/wallpaper')
  expect(unnamedDelete.statusCode === 400, 'DELETE without name should be rejected')

  const wrongTypeDelete = await call('DELETE', mediaUrl('notes.txt'))
  expect(wrongTypeDelete.statusCode === 400, 'DELETE of unsupported type should be rejected')

  // DELETE 只删不再被配置引用的文件
  const referencedDelete = await call('DELETE', mediaUrl('keep.png'))
  expect(referencedDelete.statusCode === 409, 'DELETE of referenced file should return 409')
  expect(existsSync(join(mediaDir, 'keep.png')), 'referenced file must stay')

  const unusedDelete = await call('DELETE', mediaUrl('uploaded.png'))
  expect(unusedDelete.statusCode === 200, 'DELETE of unused file should return 200')
  expect(!existsSync(join(mediaDir, 'uploaded.png')), 'unused file should be removed')

  const secondDelete = await call('DELETE', mediaUrl('uploaded.png'))
  expect(secondDelete.statusCode === 200, 'DELETE should be idempotent')

  // 上传大小限制：声明值超限和流式超限都返回 413，且不留下文件
  const tooBigDeclared = await call('POST', mediaUrl('big-declared.png'), {
    headers: { 'content-length': String(50 * 1024 * 1024 + 1) },
  })
  expect(tooBigDeclared.statusCode === 413, 'declared oversize should return 413')
  expect(!existsSync(join(mediaDir, 'big-declared.png')), 'declared oversize should not create file')

  const tooBigStream = await call('POST', mediaUrl('big-stream.png'), {
    headers: { 'content-type': 'image/png' },
    body: Buffer.alloc(50 * 1024 * 1024 + 1, 1),
  })
  expect(tooBigStream.statusCode === 413, 'streamed oversize should return 413')
  expect(jsonOf(tooBigStream).error.includes('50MB'), 'streamed oversize should explain the limit')
  expect(!existsSync(join(mediaDir, 'big-stream.png')), 'streamed oversize should not leave file')

  // xdg-open 清理函数本身仍可用（是否调用由 DSHBox 目录存在性 gate）
  const stale = join(home, 'xdg-open.request')
  writeFileSync(stale, 'request')
  expect(mod.cleanupStaleXdgOpenRequest(stale) === true, 'cleanup should remove stale request')
  expect(!existsSync(stale), 'stale request should be gone')
  expect(mod.cleanupStaleXdgOpenRequest(stale) === false, 'cleanup should report missing request as false')

  console.log({
    cacheHeader: true,
    postNoStore: true,
    range: true,
    filenameCleaning: true,
    deleteGuard: true,
    uploadLimit: true,
  })
  console.log('host-route tests passed')
} finally {
  rmSync(home, { recursive: true, force: true })
}
