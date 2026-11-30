import {
  StandardPaletteKeys,
  type ChromaRule,
  type HueRule,
  type PaletteRoleRule,
  type PaletteVariant,
  type StandardPaletteKey,
} from '../../ports/index.ts'

const StandardPaletteKeySet: ReadonlySet<string> = new Set<string>(StandardPaletteKeys)

function assertFiniteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid ${label}: expected a finite number, got ${String(value)}.`)
  }
  return value
}

export function validateHueRule(rule: HueRule, context: string): void {
  if (rule === null || typeof rule !== 'object') {
    throw new Error(`Invalid hue rule for ${context}: expected an object.`)
  }
  switch (rule.mode) {
    case 'offset':
      assertFiniteNumber(rule.degrees, `${context}.hue.degrees`)
      return
    case 'fixed':
      assertFiniteNumber(rule.hue, `${context}.hue.hue`)
      return
    case 'relativeTo':
      if (typeof rule.role !== 'string' || rule.role.trim().length === 0) {
        throw new Error(`Invalid ${context}.hue.role: expected a non-empty role name.`)
      }
      assertFiniteNumber(rule.degrees, `${context}.hue.degrees`)
      return
    default:
      throw new Error(`Invalid hue rule mode for ${context}: ${String((rule as { mode?: unknown }).mode)}.`)
  }
}

export function validateChromaRule(rule: ChromaRule, context: string): void {
  if (rule === null || typeof rule !== 'object') {
    throw new Error(`Invalid chroma rule for ${context}: expected an object.`)
  }
  switch (rule.mode) {
    case 'scale':
    case 'relativeTo': {
      if (rule.mode === 'relativeTo') {
        if (typeof rule.role !== 'string' || rule.role.trim().length === 0) {
          throw new Error(`Invalid ${context}.chroma.role: expected a non-empty role name.`)
        }
      }
      const factor = assertFiniteNumber(rule.factor, `${context}.chroma.factor`)
      if (factor < 0) {
        throw new Error(`Invalid ${context}.chroma.factor: must be >= 0, got ${factor}.`)
      }
      if (rule.min !== undefined) {
        const min = assertFiniteNumber(rule.min, `${context}.chroma.min`)
        if (min < 0) {
          throw new Error(`Invalid ${context}.chroma.min: must be >= 0, got ${min}.`)
        }
      }
      if (rule.max !== undefined) {
        const max = assertFiniteNumber(rule.max, `${context}.chroma.max`)
        if (max < 0) {
          throw new Error(`Invalid ${context}.chroma.max: must be >= 0, got ${max}.`)
        }
      }
      if (rule.min !== undefined && rule.max !== undefined && rule.min > rule.max) {
        throw new Error(`Invalid ${context}.chroma bounds: min (${rule.min}) must be <= max (${rule.max}).`)
      }
      return
    }
    case 'fixed': {
      const chroma = assertFiniteNumber(rule.chroma, `${context}.chroma.chroma`)
      if (chroma < 0) {
        throw new Error(`Invalid ${context}.chroma.chroma: must be >= 0, got ${chroma}.`)
      }
      return
    }
    case 'neutral': {
      if (rule.scale !== undefined) {
        const scale = assertFiniteNumber(rule.scale, `${context}.chroma.scale`)
        if (scale < 0) {
          throw new Error(`Invalid ${context}.chroma.scale: must be >= 0, got ${scale}.`)
        }
      }
      if (rule.warmBase !== undefined) {
        const warmBase = assertFiniteNumber(rule.warmBase, `${context}.chroma.warmBase`)
        if (warmBase < 0) {
          throw new Error(`Invalid ${context}.chroma.warmBase: must be >= 0, got ${warmBase}.`)
        }
      }
      if (rule.coolBase !== undefined) {
        const coolBase = assertFiniteNumber(rule.coolBase, `${context}.chroma.coolBase`)
        if (coolBase < 0) {
          throw new Error(`Invalid ${context}.chroma.coolBase: must be >= 0, got ${coolBase}.`)
        }
      }
      if (rule.referenceHue !== undefined && rule.referenceHue !== 'seed' && rule.referenceHue !== 'self') {
        throw new Error(`Invalid ${context}.chroma.referenceHue: expected 'seed' or 'self'.`)
      }
      return
    }
    default:
      throw new Error(`Invalid chroma rule mode for ${context}: ${String((rule as { mode?: unknown }).mode)}.`)
  }
}

export function validateRoleRule(rule: PaletteRoleRule, context: string): void {
  if (rule === null || typeof rule !== 'object') {
    throw new Error(`Invalid role rule for ${context}: expected an object.`)
  }
  if (rule.kind === 'parametric') {
    validateHueRule(rule.hue, context)
    validateChromaRule(rule.chroma, context)
    return
  }
  if (rule.kind === 'hex') {
    if (typeof rule.hex !== 'string' || rule.hex.trim().length === 0) {
      throw new Error(`Invalid ${context}.hex: expected a non-empty hex string.`)
    }
    if (rule.harmonizeMaxShift !== undefined) {
      const shift = assertFiniteNumber(rule.harmonizeMaxShift, `${context}.harmonizeMaxShift`)
      if (shift < 0) {
        throw new Error(`Invalid ${context}.harmonizeMaxShift: must be >= 0, got ${shift}.`)
      }
    }
    return
  }
  throw new Error(`Invalid role rule kind for ${context}: ${String((rule as { kind?: unknown }).kind)}.`)
}

export function validatePaletteVariant(variant: PaletteVariant): void {
  if (variant === null || typeof variant !== 'object' || Array.isArray(variant)) {
    throw new Error('Invalid PaletteVariant: expected an object.')
  }
  if (typeof variant.id !== 'string' || variant.id.trim().length === 0) {
    throw new Error('Invalid PaletteVariant.id: expected a non-empty string.')
  }
  if (typeof variant.name !== 'string' || variant.name.trim().length === 0) {
    throw new Error('Invalid PaletteVariant.name: expected a non-empty string.')
  }
  if (variant.roles === null || typeof variant.roles !== 'object' || Array.isArray(variant.roles)) {
    throw new Error(`Invalid PaletteVariant "${variant.id}": roles must be an object.`)
  }
  for (const key of StandardPaletteKeys) {
    const rule = variant.roles[key as StandardPaletteKey]
    if (!rule) {
      throw new Error(`Invalid PaletteVariant "${variant.id}": missing required role "${key}".`)
    }
    validateRoleRule(rule, `variant(${variant.id}).roles.${key}`)
  }
  if (variant.extras === null || typeof variant.extras !== 'object' || Array.isArray(variant.extras)) {
    throw new Error(`Invalid PaletteVariant "${variant.id}": extras must be an object.`)
  }
  for (const [extraKey, extraRule] of Object.entries(variant.extras)) {
    if (extraKey.trim().length === 0) {
      throw new Error(`Invalid PaletteVariant "${variant.id}": extra role name must be non-empty.`)
    }
    if (StandardPaletteKeySet.has(extraKey)) {
      throw new Error(
        `Invalid PaletteVariant "${variant.id}": extra role "${extraKey}" conflicts with a standard palette role.`
      )
    }
    validateRoleRule(extraRule, `variant(${variant.id}).extras.${extraKey}`)
  }
}

export function freezePaletteVariant(variant: PaletteVariant): PaletteVariant {
  const frozenRoles: Record<string, PaletteRoleRule> = {}
  for (const key of StandardPaletteKeys) {
    frozenRoles[key] = Object.freeze({ ...variant.roles[key] })
  }
  const frozenExtras: Record<string, PaletteRoleRule> = {}
  for (const [key, rule] of Object.entries(variant.extras)) {
    frozenExtras[key] = Object.freeze({ ...rule })
  }
  return Object.freeze({
    id: variant.id,
    name: variant.name,
    roles: Object.freeze(frozenRoles) as Readonly<Record<StandardPaletteKey, PaletteRoleRule>>,
    extras: Object.freeze(frozenExtras),
  })
}
