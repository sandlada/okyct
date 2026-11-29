import {
  type EmissivePanelSpec,
  type EmissivePanelType,
} from '../../ports/index.ts'

function deepFreezePanelSpecs<T extends object>(obj: T): Readonly<T> {
  for (const value of Object.values(obj)) {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreezePanelSpecs(value as object)
    }
  }
  return Object.freeze(obj)
}

export const EmissivePanelSpecs: Readonly<Record<EmissivePanelType, EmissivePanelSpec>> =
  deepFreezePanelSpecs({
  'standard-lcd': {
    id: 'standard-lcd',
    name: 'Standard IPS / Mini-LED LCD',
    shortName: 'Standard LCD',
    badge: 'Global Backlight',
    subpixelGeometry: 'rgb-stripe',
    geometryLabel: 'RGB Stripe (Standard Vertical Subpixels)',
    description:
      'Relies on a constant backlight modulated by liquid crystals; power draw is largely independent of pixel tone with zero subpixel cutoff or burn-in.',
    darkSurfaceTones: {
      lowest: 4,
      surface: 6,
      low: 10,
      container: 12,
      high: 17,
      highest: 22,
      bright: 24,
    },
    lightPeakToneCap: 100,
    smearRiseTimeMs: 4.5,
  },
  'oled-true-black': {
    id: 'oled-true-black',
    name: 'OLED True-Black (Zero-Power Cutoff)',
    shortName: 'OLED True-Black',
    badge: 'T=0 Pixel Cutoff',
    subpixelGeometry: 'rgb-stripe',
    geometryLabel: 'RGB OLED (Self-Emissive Pixels)',
    description:
      'Anchors base dark surfaces to #000000 (T=0) to fully power down organic emitters for maximum static battery savings, trading off ~18.5 ms turn-on black smearing.',
    darkSurfaceTones: {
      lowest: 0,
      surface: 0,
      low: 4,
      container: 8,
      high: 13,
      highest: 18,
      bright: 22,
    },
    lightPeakToneCap: 100,
    smearRiseTimeMs: 18.5,
  },
  'amoled-anti-smear': {
    id: 'amoled-anti-smear',
    name: 'AMOLED 120Hz Anti-Smear (Pre-Biased)',
    shortName: 'AMOLED Anti-Smear',
    badge: 'T=4 Sub-Threshold Bias',
    subpixelGeometry: 'diamond-pentile',
    geometryLabel: 'Diamond PenTile (Subpixel-Shared Matrix)',
    description:
      'Tuned for 120Hz mobile AMOLED panels: holds lowest dark surfaces above sub-threshold turn-on (T=3..4) to eliminate scroll black smearing and tame PenTile fringing.',
    darkSurfaceTones: {
      lowest: 3,
      surface: 4,
      low: 8,
      container: 12,
      high: 16,
      highest: 21,
      bright: 24,
    },
    lightPeakToneCap: 98,
    smearRiseTimeMs: 1.6,
  },
  'micro-oled-xr': {
    id: 'micro-oled-xr',
    name: 'MicroOLED Silicon XR (Low-Halation)',
    shortName: 'MicroOLED XR',
    badge: 'Anti-Halation + Anti-ABL',
    subpixelGeometry: 'micro-oled-hex',
    geometryLabel: 'Silicon Tandem Micro-Cavity',
    description:
      'Engineered for XR headsets: raises dark velvet floor to T=8 and caps peak highlights at T=92 to suppress Pancake lens internal halation and backplane ABL dimming.',
    darkSurfaceTones: {
      lowest: 6,
      surface: 8,
      low: 12,
      container: 16,
      high: 20,
      highest: 25,
      bright: 28,
    },
    lightPeakToneCap: 92,
    smearRiseTimeMs: 0.4,
  },
  'woled-desktop': {
    id: 'woled-desktop',
    name: 'WRGB Tandem OLED (Desktop / TV)',
    shortName: 'WOLED Desktop',
    badge: 'WRGB White Subpixel',
    subpixelGeometry: 'wrgb-stripe',
    geometryLabel: 'WRGB Stripe (White Subpixel Assisted)',
    description:
      'Models desktop/TV WRGB Tandem OLED panels where a dedicated high-efficiency white subpixel carries achromatic luminance, reducing RGB emitter stress on bright surfaces.',
    darkSurfaceTones: {
      lowest: 2,
      surface: 4,
      low: 8,
      container: 12,
      high: 16,
      highest: 21,
      bright: 24,
    },
    lightPeakToneCap: 98,
    smearRiseTimeMs: 0.3,
  },
})
