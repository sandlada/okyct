import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EmitterStates,
  EmissivePanelTypes,
  SubpixelGeometries,
} from './display-physics.port.ts'

test('display physics port keeps panel, geometry, and emitter contracts without a default spec table', () => {
  assert.equal(EmissivePanelTypes.length, 5)
  assert.deepEqual(SubpixelGeometries, ['rgb-stripe', 'diamond-pentile', 'micro-oled-hex', 'wrgb-stripe'])
  assert.deepEqual(EmitterStates, ['off', 'near-black', 'active'])
})
