import { hexToOkyct } from '../domain/index.ts'
import {
  StandardPaletteKeys,
  type ChromaRule,
  type HueRule,
  type PaletteRoleRule,
  type PaletteVariant,
  type ResolvedRoleCoordinate,
  type ResolvedVariantCoordinates,
  type StandardPaletteKey,
} from '../ports/index.ts'
import { harmonizeHex } from './harmonize-hex.ts'
import { normalizeHue } from './internal/normalize-hue.ts'
import { validatePaletteVariant } from './internal/validate-variant.ts'
import { isWarmHue } from './is-warm-hue.ts'
import { PaletteVariants } from './palette-variants.ts'

const StandardPaletteKeySet: ReadonlySet<string> = new Set<string>(StandardPaletteKeys)

function getRoleDependencies(rule: PaletteRoleRule): {
  hueDependency?: string
  chromaDependency?: string
} {
  if (rule.kind !== 'parametric') {
    return {}
  }
  return {
    hueDependency: rule.hue.mode === 'relativeTo' ? rule.hue.role : undefined,
    chromaDependency: rule.chroma.mode === 'relativeTo' ? rule.chroma.role : undefined,
  }
}

function resolveHue(rule: HueRule, seedHue: number, resolved: Map<string, ResolvedRoleCoordinate>): number {
  switch (rule.mode) {
    case 'offset':
      return normalizeHue(seedHue + rule.degrees)
    case 'fixed':
      return normalizeHue(rule.hue)
    case 'relativeTo': {
      const target = resolved.get(rule.role)
      if (!target) {
        throw new Error(`Missing resolved hue dependency "${rule.role}".`)
      }
      return normalizeHue(target.hue + rule.degrees)
    }
  }
}

function clampChroma(
  baseChroma: number,
  factor: number,
  min: number | undefined,
  max: number | undefined,
  preserveAchromatic: boolean | undefined
): number {
  if (preserveAchromatic && baseChroma === 0) {
    return 0
  }
  let value = baseChroma * factor
  if (min !== undefined) {
    value = Math.max(min, value)
  }
  if (max !== undefined) {
    value = Math.min(max, value)
  }
  return Math.max(0, value)
}

function resolveChroma(
  rule: ChromaRule,
  seedHue: number,
  seedChroma: number,
  resolvedHue: number,
  resolved: Map<string, ResolvedRoleCoordinate>
): number {
  switch (rule.mode) {
    case 'scale':
      return clampChroma(seedChroma, rule.factor, rule.min, rule.max, rule.preserveAchromatic)
    case 'fixed':
      return rule.chroma
    case 'neutral': {
      const refHue = rule.referenceHue === 'self' ? resolvedHue : seedHue
      const warmBase = rule.warmBase ?? 0.012
      const coolBase = rule.coolBase ?? 0.014
      const scale = rule.scale ?? 1
      return (isWarmHue(refHue) ? warmBase : coolBase) * scale
    }
    case 'relativeTo': {
      const target = resolved.get(rule.role)
      if (!target) {
        throw new Error(`Missing resolved chroma dependency "${rule.role}".`)
      }
      return clampChroma(target.chroma, rule.factor, rule.min, rule.max, rule.preserveAchromatic)
    }
  }
}

export function resolvePaletteVariant(
  sourceHex: string,
  variant: PaletteVariant = PaletteVariants.TonalSpot,
  options: { harmonizeSemantics?: boolean } = {}
): ResolvedVariantCoordinates {
  validatePaletteVariant(variant)
  const harmonizeSemantics = options.harmonizeSemantics ?? true
  const seed = hexToOkyct(sourceHex)

  const allRules = new Map<string, PaletteRoleRule>()
  for (const key of StandardPaletteKeys) {
    allRules.set(key, variant.roles[key])
  }
  for (const [extraKey, extraRule] of Object.entries(variant.extras)) {
    allRules.set(extraKey, extraRule)
  }

  const state = new Map<string, 0 | 1 | 2>()
  const evaluationOrder: string[] = []
  const stack: string[] = []

  const visit = (role: string) => {
    const current = state.get(role) ?? 0
    if (current === 2) {
      return
    }
    if (current === 1) {
      const cycleStart = stack.indexOf(role)
      const cyclePath = [...stack.slice(cycleStart), role].join(' -> ')
      throw new Error(`Circular role dependency detected in variant "${variant.id}": ${cyclePath}`)
    }

    const rule = allRules.get(role)
    if (!rule) {
      throw new Error(`Unknown role "${role}" referenced in variant "${variant.id}".`)
    }

    state.set(role, 1)
    stack.push(role)

    const { hueDependency, chromaDependency } = getRoleDependencies(rule)
    if (hueDependency !== undefined) {
      if (!allRules.has(hueDependency)) {
        throw new Error(
          `Role "${role}" in variant "${variant.id}" references unknown hue dependency "${hueDependency}".`
        )
      }
      visit(hueDependency)
    }
    if (chromaDependency !== undefined && chromaDependency !== hueDependency) {
      if (!allRules.has(chromaDependency)) {
        throw new Error(
          `Role "${role}" in variant "${variant.id}" references unknown chroma dependency "${chromaDependency}".`
        )
      }
      visit(chromaDependency)
    }

    stack.pop()
    state.set(role, 2)
    evaluationOrder.push(role)
  }

  for (const role of allRules.keys()) {
    visit(role)
  }

  const resolvedMap = new Map<string, ResolvedRoleCoordinate>()
  for (const role of evaluationOrder) {
    const rule = allRules.get(role)!
    const isExtra = !StandardPaletteKeySet.has(role)

    if (rule.kind === 'hex') {
      const shouldHarmonize = harmonizeSemantics && (rule.harmonize ?? true)
      const finalHex = shouldHarmonize
        ? harmonizeHex(rule.hex, sourceHex, rule.harmonizeMaxShift ?? 18)
        : rule.hex
      const okyct = hexToOkyct(finalHex)
      resolvedMap.set(role, {
        role,
        hue: okyct.h,
        chroma: okyct.c,
        isExtra,
        sourceKind: 'hex',
      })
    } else {
      const { hueDependency, chromaDependency } = getRoleDependencies(rule)
      const hue = resolveHue(rule.hue, seed.h, resolvedMap)
      const chroma = resolveChroma(rule.chroma, seed.h, seed.c, hue, resolvedMap)
      resolvedMap.set(role, {
        role,
        hue,
        chroma,
        isExtra,
        sourceKind: 'parametric',
        ...(hueDependency !== undefined ? { hueDependency } : {}),
        ...(chromaDependency !== undefined ? { chromaDependency } : {}),
      })
    }
  }

  const roles = {} as Record<StandardPaletteKey, ResolvedRoleCoordinate>
  for (const key of StandardPaletteKeys) {
    roles[key] = resolvedMap.get(key)!
  }

  const extras: Record<string, ResolvedRoleCoordinate> = {}
  for (const extraKey of Object.keys(variant.extras)) {
    extras[extraKey] = resolvedMap.get(extraKey)!
  }

  return {
    variant,
    roles,
    extras,
    evaluationOrder,
  }
}
