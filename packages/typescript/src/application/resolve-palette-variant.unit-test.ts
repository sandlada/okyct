import test from 'node:test'
import assert from 'node:assert/strict'
import { createTheme, exportCssVariables } from '../adapters/index.ts'
import { defineVariant } from './define-variant.ts'
import { extendVariant } from './extend-variant.ts'
import { getBuiltInVariant } from './get-built-in-variant.ts'
import { PaletteVariants } from './palette-variants.ts'
import { resolvePaletteVariant } from './resolve-palette-variant.ts'

test('Rainbow scenario: fixed primary hue, relativeTo secondary/tertiary, custom hex error, and extras', () => {
  const rainbow = defineVariant({
    id: 'rainbow',
    name: 'Rainbow',
    base: PaletteVariants.Vibrant,
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'fixed', hue: 210 },
        chroma: { mode: 'scale', factor: 1, min: 0.14 },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'primary', degrees: 30 },
        chroma: { mode: 'relativeTo', role: 'primary', factor: 0.85, min: 0.1 },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'primary', degrees: -60 },
        chroma: { mode: 'relativeTo', role: 'primary', factor: 0.9, min: 0.11 },
      },
      error: {
        kind: 'hex',
        hex: '#D92D20',
        harmonize: false,
      },
    },
    extras: {
      spark: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'primary', degrees: 120 },
        chroma: { mode: 'fixed', chroma: 0.16 },
      },
    },
  })

  const resolved = resolvePaletteVariant('#3B82F6', rainbow)
  assert.equal(resolved.roles.primary.hue, 210)
  assert.equal(resolved.roles.secondary.hue, 240)
  assert.equal(resolved.roles.tertiary.hue, 150)
  assert.equal(resolved.extras.spark.hue, 330)
  assert.equal(resolved.extras.spark.chroma, 0.16)
  assert.equal(resolved.extras.spark.isExtra, true)

  const theme = createTheme({ sourceHex: '#3B82F6', variant: rainbow })
  assert.equal(theme.variant.id, 'rainbow')
  assert.ok(theme.palettes.extras.spark)
  assert.match(theme.palettes.extras.spark.tone(40), /^#[0-9a-f]{6}$/i)

  const css = exportCssVariables(theme.schemes.light, theme.schemes.dark, { palettes: theme.palettes })
  assert.ok(css.includes('--md-ref-palette-spark-40:'))
})

test('extendVariant supports partial parametric patches and removing extras with null', () => {
  const base = defineVariant({
    id: 'with-spark',
    base: PaletteVariants.Expressive,
    extras: {
      spark: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 45 },
        chroma: { mode: 'fixed', chroma: 0.15 },
      },
    },
  })

  const extended = extendVariant(base, {
    id: 'expressive-pinned',
    roles: {
      primary: { hue: { mode: 'fixed', hue: 260 } },
    },
    extras: {
      spark: null,
    },
  })

  assert.equal(extended.id, 'expressive-pinned')
  assert.equal(extended.roles.primary.kind, 'parametric')
  if (extended.roles.primary.kind === 'parametric') {
    assert.deepEqual(extended.roles.primary.hue, { mode: 'fixed', hue: 260 })
    assert.deepEqual(extended.roles.primary.chroma, PaletteVariants.Expressive.roles.primary.kind === 'parametric' ? PaletteVariants.Expressive.roles.primary.chroma : undefined)
  }
  assert.equal(extended.extras.spark, undefined)
})

test('resolvePaletteVariant detects circular dependencies with full cycle path', () => {
  const cyclic = defineVariant({
    id: 'cyclic',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'secondary', degrees: 10 },
        chroma: { mode: 'fixed', chroma: 0.12 },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'primary', degrees: 20 },
        chroma: { mode: 'fixed', chroma: 0.1 },
      },
    },
  })

  assert.throws(
    () => resolvePaletteVariant('#3B82F6', cyclic),
    /Circular role dependency detected.*primary -> secondary -> primary/
  )
})

test('defineVariant rejects extra role names that collide with standard palette keys', () => {
  assert.throws(
    () =>
      defineVariant({
        id: 'bad-extra',
        extras: {
          primary: {
            kind: 'parametric',
            hue: { mode: 'offset', degrees: 0 },
            chroma: { mode: 'fixed', chroma: 0.1 },
          },
        },
      }),
    /conflicts with a standard palette role/
  )
})

test('getBuiltInVariant returns built-in variants and throws on unknown names', () => {
  assert.equal(getBuiltInVariant('tonalSpot'), PaletteVariants.TonalSpot)
  assert.equal(getBuiltInVariant('fidelity'), PaletteVariants.Fidelity)
  assert.throws(() => getBuiltInVariant('unknown' as never), /Invalid built-in palette variant/)
})
