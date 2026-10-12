import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const requireFromStylelint = createRequire(require.resolve('stylelint'))
const requireFromFastGlob = createRequire(requireFromStylelint.resolve('fast-glob'))
const requireFromMicromatch = createRequire(requireFromFastGlob.resolve('micromatch'))
const braces = requireFromMicromatch('braces')

const nestedPatterns = [
  '{'.repeat(4000) + 'x' + '}'.repeat(4000),
  '('.repeat(4000) + 'x' + ')'.repeat(4000),
]

for (const pattern of nestedPatterns) {
  for (const options of [{}, { expand: true }]) {
    assert.throws(
      () => braces(pattern, options),
      { name: 'SyntaxError', message: /maximum depth/ },
    )
  }
}

assert.deepEqual(
  braces('src/**/*.{css,vue}', { expand: true }),
  ['src/**/*.css', 'src/**/*.vue'],
)

console.log('braces rejects deeply nested input and preserves normal glob expansion.')
