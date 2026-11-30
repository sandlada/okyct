import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildLandingPalette,
  buildPanelSwatches,
  buildSpectrumStops,
  buildTerrainRoleRamps,
} from './palette.ts'

describe('landing/palette', () => {
  it('builds palettes, spectrum stops, panel swatches, and terrain ramps', () => {
    const palette = buildLandingPalette('#1A73E8')
    assert.ok(palette.rows.length > 0)
    const stops = buildSpectrumStops('#1A73E8')
    assert.ok(stops.length > 0)
    const swatches = buildPanelSwatches('#1A73E8')
    assert.ok(swatches.length > 0)
    const roles = buildTerrainRoleRamps('#1A73E8', false)
    assert.equal(typeof roles, 'object')
    assert.ok(roles !== null)
    assert.ok(Object.keys(roles).length > 0)
  })

  it('keeps gray terrain accents achromatic', () => {
    const roles = buildTerrainRoleRamps('#808080', false, 4)
    for (const hex of [...roles.primary.low, ...roles.primary.high, ...roles.tertiary.low, ...roles.tertiary.high]) {
      assert.equal(hex.slice(1, 3), hex.slice(3, 5), hex)
      assert.equal(hex.slice(3, 5), hex.slice(5, 7), hex)
    }
  })
})
