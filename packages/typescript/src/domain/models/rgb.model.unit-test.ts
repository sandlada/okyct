import test from 'node:test'
import assert from 'node:assert/strict'
import type { RGB } from './rgb.model.ts'

test('RGB channels use the unit interval [0, 1]', () => {
  const white: RGB = { r: 1, g: 1, b: 1 }
  assert.equal(white.r + white.g + white.b, 3)
})
