import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BuiltInVariantNames,
  PaletteVariants,
  createPalettesFromSource,
  getBuiltInVariant,
  resolvePaletteVariant,
} from './presets.ts'

test('BuiltInVariantNames and PaletteVariants expose all 6 built-in presets', () => {
  assert.equal(BuiltInVariantNames.length, 6)
  assert.equal(PaletteVariants.TonalSpot.id, 'tonalSpot')

  for (const name of BuiltInVariantNames) {
    const preset = getBuiltInVariant(name)
    assert.equal(preset.id, name)
    const resolved = resolvePaletteVariant('#3B82F6', preset)
    assert.ok(resolved.roles.primary)
    const palettes = createPalettesFromSource('#3B82F6', { variant: preset })
    assert.ok(palettes.primary.tone(40).startsWith('#'))
  }
})
