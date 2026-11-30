import { BuiltInVariantNames, type BuiltInVariantName, type PaletteVariant } from '../ports/index.ts'
import { PaletteVariants } from './palette-variants.ts'

const BuiltInVariantMap: Readonly<Record<BuiltInVariantName, PaletteVariant>> = {
  tonalSpot: PaletteVariants.TonalSpot,
  vibrant: PaletteVariants.Vibrant,
  expressive: PaletteVariants.Expressive,
  neutral: PaletteVariants.Neutral,
  monochrome: PaletteVariants.Monochrome,
  fidelity: PaletteVariants.Fidelity,
}

export function getBuiltInVariant(name: BuiltInVariantName): PaletteVariant {
  if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(BuiltInVariantMap, name)) {
    throw new Error(
      `Invalid built-in palette variant: "${String(name)}". Expected one of: ${BuiltInVariantNames.join(', ')}.`
    )
  }
  return BuiltInVariantMap[name]
}
