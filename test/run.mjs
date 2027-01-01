import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('.', import.meta.url))
const home = mkdtempSync(join(tmpdir(), 'dsh-chat-canvas-test-'))
const mediaDir = join(home, 'plugin-data', 'chat-canvas')
mkdirSync(mediaDir, { recursive: true })
for (const name of ['saved-image.png', 'blur.png', 'saved-video.mp4', 'splash.png', 'splash-blur.png']) {
  writeFileSync(join(mediaDir, name), 'test fixture')
}

const tests = [
  'host.test.mjs',
  'field-sync.mjs',
  'css-snapshot.mjs',
  'client-settings.test.mjs',
  'client-colors.test.mjs',
  'client-reset.test.mjs',
  'client-reset-confirm.test.mjs',
  'client-card-color.test.mjs',
  'client-desktop-guide.test.mjs',
  'client-style-tag.test.mjs',
  'client-splash-switch.test.mjs',
  'host-textmerge.test.mjs',
  'host-media.test.mjs',
  'host-route.test.mjs',
]

try {
  for (const file of tests) {
    const result = spawnSync(process.execPath, [join(dir, file)], {
      cwd: dir,
      env: { ...process.env, DSH_HOME: home },
      stdio: 'inherit',
    })
    if (result.status !== 0) {
      console.error(`\nFAILED: ${file}`)
      process.exit(result.status ?? 1)
    }
  }
  console.log('\nAll tests passed.')
} finally {
  rmSync(home, { recursive: true, force: true })
}
