import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BuiltInVariantNames,
  CssSchemeModes,
  EmissivePanelTypes,
  StandardTones,
  SubpixelGeometries,
  ThemeModes,
} from './index.ts'

test('ports barrel re-exports inbound and outbound port constants', () => {
  assert.ok(StandardTones.includes(50))
  assert.ok(BuiltInVariantNames.includes('tonalSpot'))
  assert.deepEqual(ThemeModes, ['light', 'dark'])
  assert.ok(EmissivePanelTypes.includes('amoled-anti-smear'))
  assert.ok(SubpixelGeometries.includes('diamond-pentile'))
  assert.deepEqual(CssSchemeModes, ['class', 'light-dark'])
})
