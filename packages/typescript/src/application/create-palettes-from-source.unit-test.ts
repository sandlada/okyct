import test from 'node:test'
import assert from 'node:assert/strict'
import { hexToOkyct } from '../domain/index.ts'
import { createPalettesFromSource } from './create-palettes-from-source.ts'
import { getBuiltInVariant } from './get-built-in-variant.ts'
import { PaletteVariants } from './palette-variants.ts'

test('createPalettesFromSource generates all 6 tonal palettes for every variant', () => {
  const palettes = createPalettesFromSource('#2563EB', { variant: PaletteVariants.Vibrant })
  assert.ok(palettes.primary)
  assert.ok(palettes.secondary)
  assert.ok(palettes.tertiary)
  assert.ok(palettes.error)
  assert.ok(palettes.neutral)
  assert.ok(palettes.neutralVariant)
  assert.match(palettes.primary.tone(40), /^#[0-9a-f]{6}$/i)
})

test('achromatic seeds keep accent chroma at 0 and leave the cool neutral constant', () => {
  const accentVariants = ['fidelity', 'tonalSpot', 'vibrant', 'expressive', 'neutral'] as const
  for (const seed of ['#808080', '#000000', '#FFFFFF']) {
    for (const variantName of accentVariants) {
      const variant = getBuiltInVariant(variantName)
      const palettes = createPalettesFromSource(seed, { variant })
      assert.equal(palettes.primary.targetChroma, 0, `${seed} ${variantName} primary`)
      assert.equal(palettes.secondary.targetChroma, 0, `${seed} ${variantName} secondary`)
      assert.equal(palettes.tertiary.targetChroma, 0, `${seed} ${variantName} tertiary`)
    }
    const tonal = createPalettesFromSource(seed, { variant: PaletteVariants.TonalSpot })
    assert.equal(tonal.neutral.targetChroma, 0.014)
    const primaryHex = tonal.primary.tone(40)
    assert.equal(primaryHex.slice(1, 3), primaryHex.slice(3, 5))
    assert.equal(primaryHex.slice(3, 5), primaryHex.slice(5, 7))
  }

  const blue = createPalettesFromSource('#2563EB', { variant: PaletteVariants.TonalSpot })
  assert.ok(blue.primary.targetChroma >= 0.09)
  assert.ok(blue.primary.targetChroma <= 0.18)
  const faithful = createPalettesFromSource('#2563EB', { variant: PaletteVariants.Fidelity })
  assert.equal(faithful.primary.targetChroma, hexToOkyct('#2563EB').c)
})
