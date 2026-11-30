import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PaletteVariants } from '../../color/palettes.ts'
import {
  renameVariant,
  setVariant,
  studioReducer,
  updateVariantRole,
  upsertExtraRole,
  removeExtraRole,
} from '../studio/slice.ts'

test('studioReducer manages PaletteVariant lifecycle directly', () => {
  let state = studioReducer(undefined, { type: '@@INIT' })
  assert.equal(state.variant.id, PaletteVariants.TonalSpot.id)

  state = studioReducer(state, setVariant(PaletteVariants.Vibrant))
  assert.equal(state.variant.id, 'vibrant')

  state = studioReducer(state, renameVariant({ name: 'My Vibrant' }))
  assert.equal(state.variant.name, 'My Vibrant')

  state = studioReducer(
    state,
    updateVariantRole({
      role: 'primary',
      rule: {
        kind: 'parametric',
        hue: { mode: 'fixed', hue: 210 },
        chroma: { mode: 'scale', factor: 1, min: 0.14 },
      },
    }),
  )
  assert.equal(state.variant.roles.primary.kind, 'parametric')

  state = studioReducer(
    state,
    upsertExtraRole({
      name: 'spark',
      rule: {
        kind: 'parametric',
        hue: { mode: 'relativeTo', role: 'primary', degrees: 120 },
        chroma: { mode: 'fixed', chroma: 0.16 },
      },
    }),
  )
  assert.ok(state.variant.extras?.spark)

  state = studioReducer(state, removeExtraRole('spark'))
  assert.equal(state.variant.extras?.spark, undefined)
})
