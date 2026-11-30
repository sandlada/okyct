import {
  type CreatePalettesOptions,
  type PaletteVariant,
  type TonalPaletteOptions,
} from '../ports/index.ts'
import type { PaletteSet } from './palette-set.ts'
import { PaletteVariants } from './palette-variants.ts'
import { resolvePaletteVariant } from './resolve-palette-variant.ts'
import { TonalPalette } from './tonal-palette.ts'

export function createPalettesFromSource(
  sourceHex: string,
  options: CreatePalettesOptions = {}
): PaletteSet {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new Error('Invalid createPalettesFromSource options: expected an object.')
  }
  const variant: PaletteVariant = options.variant ?? PaletteVariants.TonalSpot
  if (options.harmonizeSemantics !== undefined && typeof options.harmonizeSemantics !== 'boolean') {
    throw new Error('Invalid harmonizeSemantics option: expected a boolean.')
  }
  const harmonizeSemantics = options.harmonizeSemantics ?? true

  const paletteOpts: TonalPaletteOptions = {
    gamut: options.gamut,
    hkCompensation: options.hkCompensation,
    softKnee: options.softKnee,
    maxCacheSize: options.maxCacheSize,
  }

  const resolved = resolvePaletteVariant(sourceHex, variant, { harmonizeSemantics })

  const extras: Record<string, TonalPalette> = {}
  for (const [extraKey, coord] of Object.entries(resolved.extras)) {
    extras[extraKey] = new TonalPalette(coord.hue, coord.chroma, paletteOpts)
  }

  return {
    primary: new TonalPalette(resolved.roles.primary.hue, resolved.roles.primary.chroma, paletteOpts),
    secondary: new TonalPalette(resolved.roles.secondary.hue, resolved.roles.secondary.chroma, paletteOpts),
    tertiary: new TonalPalette(resolved.roles.tertiary.hue, resolved.roles.tertiary.chroma, paletteOpts),
    neutral: new TonalPalette(resolved.roles.neutral.hue, resolved.roles.neutral.chroma, paletteOpts),
    neutralVariant: new TonalPalette(
      resolved.roles.neutralVariant.hue,
      resolved.roles.neutralVariant.chroma,
      paletteOpts
    ),
    error: new TonalPalette(resolved.roles.error.hue, resolved.roles.error.chroma, paletteOpts),
    warning: new TonalPalette(resolved.roles.warning.hue, resolved.roles.warning.chroma, paletteOpts),
    success: new TonalPalette(resolved.roles.success.hue, resolved.roles.success.chroma, paletteOpts),
    info: new TonalPalette(resolved.roles.info.hue, resolved.roles.info.chroma, paletteOpts),
    extras: Object.freeze(extras),
  }
}
