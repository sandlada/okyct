import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store.ts'
import { createPalettesFromSource, resolvePaletteVariant } from '../../color/palettes.ts'

const selectSettledHex = (state: RootState) => state.studio.settledSourceHex
const selectVariant = (state: RootState) => state.studio.variant
const selectHarmonize = (state: RootState) => state.studio.harmonize

export const selectVariantCoordinates = createSelector(
  [selectSettledHex, selectVariant, selectHarmonize],
  (hex, variant, harmonize) =>
    resolvePaletteVariant(hex, variant, { harmonizeSemantics: harmonize }),
)

export const selectVariantPalettes = createSelector(
  [selectSettledHex, selectVariant, selectHarmonize],
  (hex, variant, harmonize) =>
    createPalettesFromSource(hex, { variant, harmonizeSemantics: harmonize }),
)
