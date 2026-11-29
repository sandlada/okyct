import test from 'node:test'
import assert from 'node:assert/strict'
import type { EmissivePanelSpec, EmissivePanelType, IDisplayPhysicsPort } from '../ports/index.ts'
import { buildDynamicSchemeWithPhysics } from './build-dynamic-scheme-with-physics.ts'
import { createPalettesFromSource } from './create-palettes-from-source.ts'

const StandardLcdPhysicsPort: Pick<
  IDisplayPhysicsPort,
  'getPanelSpec' | 'applyBlueBurnInGuard' | 'applySubpixelEdgeCompensation'
> = {
  getPanelSpec(profile: EmissivePanelType): EmissivePanelSpec {
    return {
      id: profile,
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
    }
  },
  applyBlueBurnInGuard(hex: string): string {
    return hex
  },
  applySubpixelEdgeCompensation(hex: string): string {
    return hex
  },
}

test('buildDynamicSchemeWithPhysics builds light and dark schemes with optional state layers', () => {
  const palettes = createPalettesFromSource('#2563EB')
  const light = buildDynamicSchemeWithPhysics(
    palettes,
    { mode: 'light', stateLayers: ['hovered'] },
    StandardLcdPhysicsPort
  )
  const dark = buildDynamicSchemeWithPhysics(palettes, { mode: 'dark' }, StandardLcdPhysicsPort)

  assert.match(light.primary, /^#[0-9a-f]{6}$/i)
  assert.match(dark.surface, /^#[0-9a-f]{6}$/i)
  assert.ok(light.stateLayers?.primaryHovered)
  assert.notEqual(light.surface, dark.surface)
})

test('buildDynamicSchemeWithPhysics requires a physics port and rejects contrastLevel outside [-1, 1]', () => {
  const palettes = createPalettesFromSource('#2563EB')
  assert.throws(
    () => buildDynamicSchemeWithPhysics(palettes, { mode: 'light' }),
    /A display physics port is required\./
  )
  assert.throws(
    () => buildDynamicSchemeWithPhysics(palettes, { contrastLevel: 2 }, StandardLcdPhysicsPort),
    /Invalid contrastLevel: 2\. Expected a finite number in \[-1\.0, 1\.0\]\./
  )
  assert.throws(
    () => buildDynamicSchemeWithPhysics(palettes, { contrastLevel: -2 }, StandardLcdPhysicsPort),
    /Invalid contrastLevel: -2\. Expected a finite number in \[-1\.0, 1\.0\]\./
  )

  const low = buildDynamicSchemeWithPhysics(palettes, { mode: 'dark', contrastLevel: -1 }, StandardLcdPhysicsPort)
  const high = buildDynamicSchemeWithPhysics(palettes, { mode: 'dark', contrastLevel: 1 }, StandardLcdPhysicsPort)
  assert.match(low.primary, /^#[0-9a-f]{6}$/i)
  assert.match(high.primary, /^#[0-9a-f]{6}$/i)

  const boosted = buildDynamicSchemeWithPhysics(
    palettes,
    { mode: 'dark', contrastLevel: 0.8, ambient: 'bright' },
    StandardLcdPhysicsPort
  )
  const capped = buildDynamicSchemeWithPhysics(
    palettes,
    { mode: 'dark', contrastLevel: 1, ambient: 'bright' },
    StandardLcdPhysicsPort
  )
  assert.equal(boosted.primary, capped.primary)
})
