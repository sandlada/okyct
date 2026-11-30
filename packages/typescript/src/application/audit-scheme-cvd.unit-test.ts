import test from 'node:test'
import assert from 'node:assert/strict'
import type { EmissivePanelSpec, EmissivePanelType } from '../ports/index.ts'
import { auditSchemeCvd } from './audit-scheme-cvd.ts'
import { buildDynamicSchemeWithPhysics } from './build-dynamic-scheme-with-physics.ts'
import { createPalettesFromSource } from './create-palettes-from-source.ts'

const physicsPort = {
  getPanelSpec(profile: EmissivePanelType): EmissivePanelSpec {
    return {
      id: profile,
      name: 'Standard LCD',
      shortName: 'Standard LCD',
      badge: 'Global Backlight',
      subpixelGeometry: 'rgb-stripe',
      geometryLabel: 'RGB Stripe',
      description: 'Standard LCD test stub.',
      darkSurfaceTones: { lowest: 4, surface: 6, low: 10, container: 12, high: 17, highest: 22, bright: 24 },
      lightPeakToneCap: 100,
      smearRiseTimeMs: 4.5,
    }
  },
  applyBlueBurnInGuard(hex: string): string {
    return hex
  },
  applySubpixelEdgeCompensation(hex: string): string {
    return hex
  },
}

test('auditSchemeCvd returns separability items for protanopia, deuteranopia, tritanopia', () => {
  const palettes = createPalettesFromSource('#2563EB')
  const scheme = buildDynamicSchemeWithPhysics(palettes, { mode: 'light' }, physicsPort)
  const report = auditSchemeCvd(scheme)
  assert.ok(report.length > 0)
  assert.ok(report.some((r) => r.cvdType === 'deuteranopia'))
})
