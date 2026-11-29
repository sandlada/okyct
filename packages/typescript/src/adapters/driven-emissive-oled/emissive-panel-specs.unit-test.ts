import test from 'node:test'
import assert from 'node:assert/strict'
import { EmissivePanelTypes, SubpixelGeometries } from '../../ports/index.ts'
import { EmissivePanelSpecs } from './emissive-panel-specs.ts'

test('EmissivePanelSpecs covers every EmissivePanelType with adapter copy and tones', () => {
  for (const panel of EmissivePanelTypes) {
    const spec = EmissivePanelSpecs[panel]
    assert.ok(spec)
    assert.equal(spec.id, panel)
    assert.ok(spec.badge.length > 0)
    assert.ok(spec.description.length > 0)
    assert.ok(spec.name.length > 0)
    assert.ok(spec.shortName.length > 0)
    assert.ok(spec.geometryLabel.length > 0)
    assert.ok(SubpixelGeometries.includes(spec.subpixelGeometry))
    assert.ok(spec.darkSurfaceTones.surface >= 0 && spec.darkSurfaceTones.surface <= 10)
    assert.ok(spec.lightPeakToneCap >= 90 && spec.lightPeakToneCap <= 100)
  }
  assert.equal(EmissivePanelSpecs['oled-true-black'].darkSurfaceTones.surface, 0)
  assert.equal(EmissivePanelSpecs['oled-true-black'].badge, 'T=0 Pixel Cutoff')
  assert.match(EmissivePanelSpecs['oled-true-black'].description, /18\.5 ms/)
  assert.equal(EmissivePanelSpecs['amoled-anti-smear'].darkSurfaceTones.surface, 4)
  assert.equal(EmissivePanelSpecs['amoled-anti-smear'].badge, 'T=4 Sub-Threshold Bias')
  assert.equal(EmissivePanelSpecs['micro-oled-xr'].lightPeakToneCap, 92)
  assert.equal(EmissivePanelSpecs['standard-lcd'].name, 'Standard IPS / Mini-LED LCD')
  assert.equal(EmissivePanelSpecs['woled-desktop'].shortName, 'WOLED Desktop')
})

test('EmissivePanelSpecs is deeply frozen against runtime mutation', () => {
  assert.equal(Object.isFrozen(EmissivePanelSpecs), true)
  assert.equal(Object.isFrozen(EmissivePanelSpecs['standard-lcd']), true)
  assert.equal(Object.isFrozen(EmissivePanelSpecs['standard-lcd'].darkSurfaceTones), true)
  assert.throws(() => {
    ;(EmissivePanelSpecs['standard-lcd'].darkSurfaceTones as { surface: number }).surface = 99
  }, TypeError)
  assert.equal(EmissivePanelSpecs['standard-lcd'].darkSurfaceTones.surface, 6)
})
