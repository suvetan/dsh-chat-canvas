import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const mod = await import('../index.js?v=' + Date.now())
const pluginDir = decodeURIComponent(new URL('..', import.meta.url).pathname)
const clientSource = readFileSync(join(pluginDir, 'client.js'), 'utf8')

const block = (start, end) => {
  const i = clientSource.indexOf(start)
  if (i < 0) throw new Error('missing client block: ' + start)
  const j = clientSource.indexOf(end, i + start.length)
  if (j < 0) throw new Error('missing end of client block: ' + start)
  return clientSource.slice(i + start.length, j)
}
const literalValue = (source) => Function('return (' + source + ')')()
const fieldKeys = (source) => {
  const keys = []
  for (const match of source.matchAll(/^\s+(\w+):\s*(.+?),\s*$/gm)) {
    keys.push({ key: match[1], value: literalValue(match[2]) })
  }
  return keys
}

const defaults = fieldKeys(block('const DEFAULTS = {', '\n    }\n\n    // 字体颜色'))
const colorFields = [...block('const COLOR_FIELDS = [', ']').matchAll(/'([^']+)'/g)].map((m) => m[1])
const allFields = [
  ...block('const ALL_FIELDS = [', '\n    ]').matchAll(/'([^']+)'/g),
].map((m) => m[1]).concat(colorFields)

const hostKeys = Object.keys(mod.Config.dict)
const legacy = new Set([
  'textTertiary', 'textCaption', 'textDimmed',
  'darkTextPrimary', 'darkTextSecondary', 'darkTextTertiary', 'darkTextCaption', 'darkTextDimmed',
  'reasoningCardEnabled', 'reasoningCardOpacity',
  'uiColor', 'wallChat', 'wallHeader',
])
const hostEditable = hostKeys.filter((key) => !legacy.has(key))
const clientDefaultKeys = defaults.map((entry) => entry.key)
const problems = []
const setEq = (a, b) => a.size === b.size && [...a].every((item) => b.has(item))
if (!setEq(new Set(hostEditable), new Set(clientDefaultKeys))) {
  problems.push('Host editable fields and client DEFAULTS differ: '
    + 'host-only=' + JSON.stringify(hostEditable.filter((key) => !clientDefaultKeys.includes(key)))
    + ' client-only=' + JSON.stringify(clientDefaultKeys.filter((key) => !hostEditable.includes(key))))
}
if (!setEq(new Set(clientDefaultKeys), new Set(allFields))) {
  problems.push('client DEFAULTS and ALL_FIELDS differ: '
    + 'default-only=' + JSON.stringify(clientDefaultKeys.filter((key) => !allFields.includes(key)))
    + ' all-only=' + JSON.stringify(allFields.filter((key) => !clientDefaultKeys.includes(key))))
}
for (const { key, value } of defaults) {
  const hostDefault = mod.Config.dict[key]?.meta?.default
  if (hostDefault !== value) problems.push(`default mismatch for ${key}: host=${JSON.stringify(hostDefault)} client=${JSON.stringify(value)}`)
}
for (const key of legacy) {
  if (clientDefaultKeys.includes(key)) problems.push(`legacy Host field must not be in client DEFAULTS: ${key}`)
}
for (const key of colorFields) {
  if (!clientDefaultKeys.includes(key)) problems.push(`COLOR_FIELDS key missing from DEFAULTS: ${key}`)
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log({
  hostFields: hostKeys.length,
  legacyHostFields: legacy.size,
  editableHostFields: hostEditable.length,
  clientDefaults: clientDefaultKeys.length,
  clientAllFields: allFields.length,
  defaultsMatch: true,
  fieldsSynced: true,
})
