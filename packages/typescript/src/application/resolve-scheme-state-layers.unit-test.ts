import test from 'node:test'
import assert from 'node:assert/strict'
import type { EmissivePanelSpec, EmissivePanelType } from '../ports/index.ts'
import { buildDynamicSchemeWithPhysics } from './build-dynamic-scheme-with-physics.ts'
import { createPalettesFromSource } from './create-palettes-from-source.ts'
import { resolveSchemeStateLayers } from './resolve-scheme-state-layers.ts'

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

test('resolveSchemeStateLayers generates requested state tokens and rejects invalid scheme', () => {
  const palettes = createPalettesFromSource('#2563EB')
  const scheme = buildDynamicSchemeWithPhysics(palettes, { mode: 'light' }, physicsPort)
  const states = resolveSchemeStateLayers(scheme, ['hovered', 'pressed'], {
    blendSpace: 'okyct',
    contrastGuard: true,
  })
  assert.match(states.primaryHovered ?? '', /^#[0-9a-f]{6}$/i)
  assert.match(states.onPrimaryHovered ?? '', /^#[0-9a-f]{6}$/i)
  assert.equal(states.primaryDragged, undefined)

  assert.throws(() => resolveSchemeStateLayers(null as never, true), /Invalid scheme/)
})
