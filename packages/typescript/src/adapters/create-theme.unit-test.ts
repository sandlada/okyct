import test from 'node:test'
import assert from 'node:assert/strict'
import { PaletteVariants } from '../application/index.ts'
import { createTheme } from './create-theme.ts'

test('createTheme builds complete light and dark schemes with palettes and customColors', () => {
  const theme = createTheme({
    sourceHex: '#2563EB',
    variant: PaletteVariants.TonalSpot,
    customColors: [{ name: 'brand', sourceHex: '#10B981' }],
  })
  assert.equal(theme.sourceHex, '#2563EB')
  assert.ok(theme.palettes.primary)
  assert.ok(theme.schemes.light.primary)
  assert.ok(theme.schemes.dark.primary)
  assert.equal(theme.customColors.light.length, 1)
})

test('createTheme rejects contrastLevel outside [-1, 1] and keeps the endpoints', () => {
  assert.throws(
    () => createTheme({ sourceHex: '#2563EB', contrastLevel: 2 }),
    /Invalid contrastLevel: 2\. Expected a finite number in \[-1\.0, 1\.0\]\./
  )
  assert.throws(
    () => createTheme({ sourceHex: '#2563EB', contrastLevel: -2 }),
    /Invalid contrastLevel: -2\. Expected a finite number in \[-1\.0, 1\.0\]\./
  )
  assert.equal(createTheme({ sourceHex: '#2563EB', contrastLevel: -1 }).contrastLevel, -1)
  assert.equal(createTheme({ sourceHex: '#2563EB', contrastLevel: 1 }).contrastLevel, 1)
})
