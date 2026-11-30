import test from 'node:test'
import assert from 'node:assert/strict'
import { createTheme } from '../create-theme.ts'
import { exportCssVariables } from './export-css-variables.ts'
import type { ResolvedCustomColor } from '../../ports/index.ts'

const IllegalCustomNames = [
  'foo; } body { background: red',
  'foo.bar',
  '/*x*/',
  '123',
  '---',
] as const

function illegalCustom(name: string): ResolvedCustomColor {
  return {
    id: name,
    name,
    label: name,
    sourceHex: '#ff0000',
    harmonizedHex: '#ff0000',
    hueShiftDeg: 0,
    color: '#ff0000',
    onColor: '#000000',
    colorContainer: '#ffcccc',
    onColorContainer: '#330000',
    wcagRatioColor: 5,
    wcagRatioContainer: 5,
    apcaLcColor: 60,
    apcaLcContainer: 60,
  }
}

test('exportCssVariables generates CSS custom properties in class and light-dark modes', () => {
  const theme = createTheme('#2563EB')
  const css = exportCssVariables(theme.schemes.light, theme.schemes.dark, {
    palettes: theme.palettes,
    schemeMode: 'class',
  })
  assert.match(css, /--md-sys-color-primary: #[0-9a-f]{6};/i)
  assert.match(css, /\.dark/)
})

test('exportCssVariables supports oklch and display-p3 CSS Color 4 formats', () => {
  const theme = createTheme({ sourceHex: '#00C853', gamut: 'display-p3' })
  const oklchCss = exportCssVariables(theme.schemes.light, theme.schemes.dark, {
    palettes: theme.palettes,
    colorFormat: 'oklch',
  })
  assert.match(oklchCss, /--md-ref-palette-primary-40: oklch\(/)
  assert.match(oklchCss, /--md-sys-color-primary: light-dark\(oklch\(/)

  const p3Css = exportCssVariables(theme.schemes.light, theme.schemes.dark, {
    palettes: theme.palettes,
    colorFormat: 'display-p3',
  })
  assert.match(p3Css, /--md-ref-palette-primary-40: color\(display-p3 /)
  assert.match(p3Css, /--md-sys-color-primary: light-dark\(color\(display-p3 /)
})

test('exportCssVariables rejects custom color names that are not CSS idents', () => {
  const theme = createTheme('#2563EB')
  for (const name of IllegalCustomNames) {
    const color = illegalCustom(name)
    for (const schemeMode of ['light-dark', 'class'] as const) {
      assert.throws(
        () =>
          exportCssVariables(theme.schemes.light, theme.schemes.dark, {
            customColorsLight: [color],
            customColorsDark: [color],
            schemeMode,
          }),
        (error: unknown) => {
          assert.ok(error instanceof Error)
          assert.ok(error.message.includes(name), error.message)
          return true
        }
      )
    }
  }
})

test('exportCssVariables keeps a brandBlue custom color', () => {
  const theme = createTheme({
    sourceHex: '#2563EB',
    customColors: [{ name: 'brandBlue', sourceHex: '#1D4ED8' }],
  })
  const css = exportCssVariables(theme.schemes.light, theme.schemes.dark, {
    customColorsLight: theme.customColors.light,
    customColorsDark: theme.customColors.dark,
  })
  assert.match(css, /--md-custom-color-brand-blue:/)
  assert.equal(css.includes('--md-custom-color-brandBlue:'), false)
})
