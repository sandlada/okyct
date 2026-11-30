import {
  StandardPaletteKeys,
  type DefineVariantInput,
  type PaletteRoleRule,
  type PaletteVariant,
  type StandardPaletteKey,
} from '../ports/index.ts'
import { freezePaletteVariant, validatePaletteVariant } from './internal/validate-variant.ts'
import { PaletteVariants } from './palette-variants.ts'

export function defineVariant(input: DefineVariantInput): PaletteVariant {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Invalid defineVariant input: expected an object.')
  }
  const base = input.base ?? PaletteVariants.TonalSpot
  validatePaletteVariant(base)

  const roles: Record<string, PaletteRoleRule> = {}
  for (const key of StandardPaletteKeys) {
    roles[key] = input.roles?.[key] ?? base.roles[key]
  }

  const extras: Record<string, PaletteRoleRule> = {
    ...base.extras,
    ...(input.extras ?? {}),
  }

  const variant: PaletteVariant = {
    id: input.id,
    name: input.name ?? input.id,
    roles: roles as Readonly<Record<StandardPaletteKey, PaletteRoleRule>>,
    extras,
  }

  validatePaletteVariant(variant)
  return freezePaletteVariant(variant)
}
