/**
 * [Hexagonal Layer: Inbound Port]
 * First-class PaletteVariant and decoupled PaletteRoleRule contracts.
 * Constraint: depends only on domain/models.
 */

export const BuiltInVariantNames = [
  'tonalSpot',
  'vibrant',
  'expressive',
  'neutral',
  'monochrome',
  'fidelity',
] as const
export type BuiltInVariantName = (typeof BuiltInVariantNames)[number]

export const StandardPaletteKeys = [
  'primary',
  'secondary',
  'tertiary',
  'neutral',
  'neutralVariant',
  'error',
  'warning',
  'success',
  'info',
] as const
export type StandardPaletteKey = (typeof StandardPaletteKeys)[number]

export const HueRuleModes = ['offset', 'fixed', 'relativeTo'] as const
export type HueRuleMode = (typeof HueRuleModes)[number]

export type HueRule =
  | { readonly mode: 'offset'; readonly degrees: number }
  | { readonly mode: 'fixed'; readonly hue: number }
  | { readonly mode: 'relativeTo'; readonly role: string; readonly degrees: number }

export const ChromaRuleModes = ['scale', 'fixed', 'neutral', 'relativeTo'] as const
export type ChromaRuleMode = (typeof ChromaRuleModes)[number]

export type ChromaRule =
  | {
      readonly mode: 'scale'
      readonly factor: number
      readonly min?: number
      readonly max?: number
      readonly preserveAchromatic?: boolean
    }
  | { readonly mode: 'fixed'; readonly chroma: number }
  | {
      readonly mode: 'neutral'
      readonly scale?: number
      readonly warmBase?: number
      readonly coolBase?: number
      readonly referenceHue?: 'seed' | 'self'
    }
  | {
      readonly mode: 'relativeTo'
      readonly role: string
      readonly factor: number
      readonly min?: number
      readonly max?: number
      readonly preserveAchromatic?: boolean
    }

export const PaletteRoleRuleKinds = ['parametric', 'hex'] as const
export type PaletteRoleRuleKind = (typeof PaletteRoleRuleKinds)[number]

export interface ParametricRoleRule {
  readonly kind: 'parametric'
  readonly hue: HueRule
  readonly chroma: ChromaRule
}

export interface HexRoleRule {
  readonly kind: 'hex'
  readonly hex: string
  readonly harmonize?: boolean
  readonly harmonizeMaxShift?: number
}

export type PaletteRoleRule = ParametricRoleRule | HexRoleRule

export type PaletteRoleRulePatch =
  | PaletteRoleRule
  | {
      readonly kind?: 'parametric'
      readonly hue?: HueRule
      readonly chroma?: ChromaRule
    }

export interface PaletteVariant {
  readonly id: string
  readonly name: string
  readonly roles: Readonly<Record<StandardPaletteKey, PaletteRoleRule>>
  readonly extras: Readonly<Record<string, PaletteRoleRule>>
}

export interface DefineVariantInput {
  readonly id: string
  readonly name?: string
  readonly base?: PaletteVariant
  readonly roles?: Readonly<Partial<Record<StandardPaletteKey, PaletteRoleRule>>>
  readonly extras?: Readonly<Record<string, PaletteRoleRule>>
}

export interface ExtendVariantInput {
  readonly id?: string
  readonly name?: string
  readonly roles?: Readonly<Partial<Record<StandardPaletteKey, PaletteRoleRulePatch>>>
  readonly extras?: Readonly<Record<string, PaletteRoleRulePatch | null>>
}

export interface ResolvedRoleCoordinate {
  readonly role: string
  readonly hue: number
  readonly chroma: number
  readonly isExtra: boolean
  readonly sourceKind: PaletteRoleRuleKind
  readonly hueDependency?: string
  readonly chromaDependency?: string
}

export interface ResolvedVariantCoordinates {
  readonly variant: PaletteVariant
  readonly roles: Readonly<Record<StandardPaletteKey, ResolvedRoleCoordinate>>
  readonly extras: Readonly<Record<string, ResolvedRoleCoordinate>>
  readonly evaluationOrder: readonly string[]
}
