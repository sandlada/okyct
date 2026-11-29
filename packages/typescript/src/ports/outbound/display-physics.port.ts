/**
 * [Hexagonal Layer: Outbound Port]
 * Emissive display physics, subpixel power telemetry, and burn-in/anti-fringing compensation contract.
 * Constraint: depends only on domain/models and sibling port contracts.
 */

import {
  EmissivePanelTypes,
  type EmissivePanelType,
  type EmissiveSchemeOptions,
  type DynamicSchemeColors,
  type SystemColorToken,
} from '../inbound/scheme-building.port.ts'

export { EmissivePanelTypes, type EmissivePanelType, type EmissiveSchemeOptions }

export const SubpixelGeometries = ['rgb-stripe', 'diamond-pentile', 'micro-oled-hex', 'wrgb-stripe'] as const
export type SubpixelGeometry = (typeof SubpixelGeometries)[number]

export interface EmissivePanelSpec {
  readonly id: EmissivePanelType
  readonly name: string
  readonly shortName: string
  readonly badge: string
  readonly subpixelGeometry: SubpixelGeometry
  readonly geometryLabel: string
  readonly description: string
  readonly darkSurfaceTones: {
    readonly lowest: number
    readonly surface: number
    readonly low: number
    readonly container: number
    readonly high: number
    readonly highest: number
    readonly bright: number
  }
  readonly lightPeakToneCap: number
  readonly smearRiseTimeMs: number
}

export const EmitterStates = ['off', 'near-black', 'active'] as const
export type EmitterState = (typeof EmitterStates)[number]

export interface ColorEmissiveTelemetry {
  hex: string
  rLinear: number
  gLinear: number
  bLinear: number
  /** Spectral-weighted single-pixel power in mW (100% full white = 1000 mW reference). */
  powerMw: number
  /** Per-channel subpixel power breakdown (mW). */
  channelPowerMw: { r: number; g: number; b: number }
  /** Physical linear luminance APL [0, 100]%. */
  aplPercent: number
  /** Blue subpixel aging stress index [0, 100]. */
  blueStressIndex: number
  /** True strictly when all sRGB channels are 0 (#000000). */
  isPixelOff: boolean
  /** Physical emitter operating regime: 'off' (#000000), 'near-black' (non-zero linear < 0.0005), or 'active'. */
  emitterState: EmitterState
}

export interface SchemeEmissiveReport {
  profile: EmissivePanelType
  spec: EmissivePanelSpec
  estimatedTotalPowerMw: number
  powerSavingsVsLcdPct: number
  channelPowerBreakdownMw: { r: number; g: number; b: number }
  aplPercent: number
  ablTriggerRisk: 'Low' | 'Moderate' | 'High'
  blueSubpixelStressIndex: number
  smearRiseTimeMs: number
  blackSmearRisk: 'None' | 'Minimal' | 'Severe (T=0 Cutoff)'
  pentileFringingRisk: 'Low' | 'Controlled' | 'Elevated'
  pixelOffRatioPct: number
  minWcagContrastAfterOpt: number
  readonly minWcagContrastPair: {
    readonly fgRole: SystemColorToken
    readonly bgRole: SystemColorToken
  }
}

export interface IDisplayPhysicsPort {
  getPanelSpec(profile: EmissivePanelType): EmissivePanelSpec
  applyBlueBurnInGuard(
    hex: string,
    options?: { maxBlueAttenuation?: number; hueShiftDeg?: number }
  ): string
  applySubpixelEdgeCompensation(
    hex: string,
    profile: EmissivePanelType,
    roleKind: 'surface' | 'foreground' | 'accent'
  ): string
  computeColorEmissiveTelemetry(hex: string): ColorEmissiveTelemetry
  analyzeEmissiveSchemeMetrics(
    scheme: DynamicSchemeColors,
    profile: EmissivePanelType
  ): SchemeEmissiveReport
}
