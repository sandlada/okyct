import {
  StandardPaletteKeys,
  type ExtendVariantInput,
  type PaletteRoleRule,
  type PaletteRoleRulePatch,
  type PaletteVariant,
  type StandardPaletteKey,
} from '../ports/index.ts'
import { freezePaletteVariant, validatePaletteVariant } from './internal/validate-variant.ts'

function mergeRoleRule(
  existing: PaletteRoleRule | undefined,
  patch: PaletteRoleRulePatch,
  context: string
): PaletteRoleRule {
  if ('kind' in patch && patch.kind === 'hex') {
    return patch
  }
  if ('kind' in patch && patch.kind === 'parametric' && 'hue' in patch && 'chroma' in patch && patch.hue && patch.chroma) {
    return {
      kind: 'parametric',
      hue: patch.hue,
      chroma: patch.chroma,
    }
  }
  if (!existing || existing.kind !== 'parametric') {
    throw new Error(
      `Cannot apply partial parametric patch to ${context}: existing rule is not parametric.`
    )
  }
  return {
    kind: 'parametric',
    hue: patch.hue ?? existing.hue,
    chroma: patch.chroma ?? existing.chroma,
  }
}

export function extendVariant(base: PaletteVariant, overrides: ExtendVariantInput): PaletteVariant {
  validatePaletteVariant(base)
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new Error('Invalid extendVariant overrides: expected an object.')
  }

  const roles: Record<string, PaletteRoleRule> = {}
  for (const key of StandardPaletteKeys) {
    const patch = overrides.roles?.[key]
    roles[key] = patch ? mergeRoleRule(base.roles[key], patch, `roles.${key}`) : base.roles[key]
  }

  const extras: Record<string, PaletteRoleRule> = { ...base.extras }
  if (overrides.extras) {
    for (const [extraKey, patch] of Object.entries(overrides.extras)) {
      if (patch === null) {
        delete extras[extraKey]
      } else {
        extras[extraKey] = mergeRoleRule(extras[extraKey], patch, `extras.${extraKey}`)
      }
    }
  }

  const variant: PaletteVariant = {
    id: overrides.id ?? base.id,
    name: overrides.name ?? (overrides.id ? overrides.id : base.name),
    roles: roles as Readonly<Record<StandardPaletteKey, PaletteRoleRule>>,
    extras,
  }

  validatePaletteVariant(variant)
  return freezePaletteVariant(variant)
}
