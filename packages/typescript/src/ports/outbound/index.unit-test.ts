import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CssSchemeModes,
  EmitterStates,
  SubpixelGeometries,
  TailwindFallbackModes,
} from './index.ts'

test('ports/outbound barrel re-exports display physics and token exporter constants', () => {
  assert.ok(SubpixelGeometries.includes('diamond-pentile'))
  assert.deepEqual(EmitterStates, ['off', 'near-black', 'active'])
  assert.deepEqual(CssSchemeModes, ['class', 'light-dark'])
  assert.deepEqual(TailwindFallbackModes, ['none', 'light-dark'])
})
