import test from 'node:test'
import assert from 'node:assert/strict'
import { getContrastRatio } from '../domain/services/get-contrast-ratio.ts'
import type { EmissivePanelSpec, EmissivePanelType } from '../ports/index.ts'
import { auditSchemeContrast } from './audit-scheme-contrast.ts'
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

test('auditSchemeContrast verifies all foreground/background pairs pass WCAG AA', () => {
  const palettes = createPalettesFromSource('#2563EB')
  const scheme = buildDynamicSchemeWithPhysics(palettes, { mode: 'light' }, physicsPort)
  const items = auditSchemeContrast(scheme)
  assert.ok(items.length > 0)
  for (const item of items) {
    assert.equal(item.wcagPassAA, true, `${item.fgRole}/${item.bgRole} failed AA: ${item.wcagRatio}`)
  }
})

test('outlineVariant stays decorative and outside the contrast closure', () => {
  const palettes = createPalettesFromSource('#2563EB')
  const scheme = buildDynamicSchemeWithPhysics(palettes, { mode: 'light', contrastLevel: 0 }, physicsPort)
  const items = auditSchemeContrast(scheme)
  assert.equal(items.some((item) => item.fgRole === 'outlineVariant'), false)
  assert.ok(getContrastRatio(scheme.outlineVariant, scheme.surface) < 3)
})
