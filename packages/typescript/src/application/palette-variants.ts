import type { PaletteRoleRule, PaletteVariant } from '../ports/index.ts'
import { freezePaletteVariant } from './internal/validate-variant.ts'

export const DefaultSemanticRoleRules = Object.freeze({
  error: Object.freeze({
    kind: 'hex',
    hex: '#BA1A1A',
    harmonize: true,
    harmonizeMaxShift: 15,
  } satisfies PaletteRoleRule),
  warning: Object.freeze({
    kind: 'hex',
    hex: '#E69900',
    harmonize: true,
    harmonizeMaxShift: 18,
  } satisfies PaletteRoleRule),
  success: Object.freeze({
    kind: 'hex',
    hex: '#1E8E3E',
    harmonize: true,
    harmonizeMaxShift: 18,
  } satisfies PaletteRoleRule),
  info: Object.freeze({
    kind: 'hex',
    hex: '#0288D1',
    harmonize: true,
    harmonizeMaxShift: 18,
  } satisfies PaletteRoleRule),
})

export const PaletteVariants: {
  readonly TonalSpot: PaletteVariant
  readonly Vibrant: PaletteVariant
  readonly Expressive: PaletteVariant
  readonly Neutral: PaletteVariant
  readonly Monochrome: PaletteVariant
  readonly Fidelity: PaletteVariant
} = Object.freeze({
  TonalSpot: freezePaletteVariant({
    id: 'tonalSpot',
    name: 'Tonal Spot',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 1, min: 0.09, max: 0.18, preserveAchromatic: true },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 15 },
        chroma: { mode: 'scale', factor: 0.45, min: 0.04, preserveAchromatic: true },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 60 },
        chroma: { mode: 'scale', factor: 0.65, min: 0.06, preserveAchromatic: true },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 1, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 2.2, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
  Vibrant: freezePaletteVariant({
    id: 'vibrant',
    name: 'Vibrant',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 1, min: 0.12, preserveAchromatic: true },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 25 },
        chroma: { mode: 'scale', factor: 0.7, min: 0.08, preserveAchromatic: true },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 60 },
        chroma: { mode: 'scale', factor: 0.85, min: 0.1, preserveAchromatic: true },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 1.5, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 2.2 * 1.3, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
  Expressive: freezePaletteVariant({
    id: 'expressive',
    name: 'Expressive',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 1, min: 0.1, preserveAchromatic: true },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 90 },
        chroma: { mode: 'scale', factor: 0.65, min: 0.07, preserveAchromatic: true },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 180 },
        chroma: { mode: 'scale', factor: 0.8, min: 0.09, preserveAchromatic: true },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 15 },
        chroma: { mode: 'neutral', scale: 1.4, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 15 },
        chroma: { mode: 'neutral', scale: 2.2 * 1.3, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
  Neutral: freezePaletteVariant({
    id: 'neutral',
    name: 'Neutral',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 0.6, max: 0.08 },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 0.35, max: 0.04 },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 40 },
        chroma: { mode: 'scale', factor: 0.45, max: 0.05 },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 0.8, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 2.2 * 0.8, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
  Monochrome: freezePaletteVariant({
    id: 'monochrome',
    name: 'Monochrome',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'fixed', chroma: 0 },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'fixed', chroma: 0 },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'fixed', chroma: 0 },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'fixed', chroma: 0 },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'fixed', chroma: 0 },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
  Fidelity: freezePaletteVariant({
    id: 'fidelity',
    name: 'Fidelity',
    roles: {
      primary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'scale', factor: 1 },
      },
      secondary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 15 },
        chroma: { mode: 'scale', factor: 0.5 },
      },
      tertiary: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 30 },
        chroma: { mode: 'scale', factor: 0.7 },
      },
      neutral: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 1, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      neutralVariant: {
        kind: 'parametric',
        hue: { mode: 'offset', degrees: 0 },
        chroma: { mode: 'neutral', scale: 2.2, warmBase: 0.012, coolBase: 0.014, referenceHue: 'seed' },
      },
      ...DefaultSemanticRoleRules,
    },
    extras: {},
  }),
})
