import test from 'node:test'
import assert from 'node:assert/strict'
import { createTheme } from '../create-theme.ts'
import { exportTailwindV4 } from './export-tailwind-v4.ts'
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

test('exportTailwindV4 generates @theme block with color tokens', () => {
  const theme = createTheme('#2563EB')
  const tw = exportTailwindV4(theme.schemes.light, theme.schemes.dark)
  assert.match(tw, /@theme/)
  assert.match(tw, /--color-primary:/)
})

test('exportTailwindV4 supports oklch and display-p3 color formats', () => {
  const theme = createTheme({ sourceHex: '#2563EB', gamut: 'display-p3' })
  const twOklch = exportTailwindV4(theme.schemes.light, theme.schemes.dark, {
    colorFormat: 'oklch',
  })
  assert.match(twOklch, /--color-primary: var\(--md-sys-color-primary, light-dark\(oklch\(/)

  const twP3 = exportTailwindV4(theme.schemes.light, theme.schemes.dark, {
    colorFormat: 'display-p3',
  })
  assert.match(twP3, /--color-primary: var\(--md-sys-color-primary, light-dark\(color\(display-p3 /)
})

test('exportTailwindV4 throws on custom color collisions with system roles or other custom colors', () => {
  const sysCollision = createTheme({ sourceHex: '#2563EB', customColors: { primary: '#FF0000' } })
  assert.throws(() => sysCollision.export('tailwind'), /Token key collision in exportTailwindV4/)

  const customCollision = createTheme({
    sourceHex: '#2563EB',
    customColors: [
      { name: 'brandBlue', sourceHex: '#FF0000' },
      { name: 'brand-blue', sourceHex: '#00FF00' },
    ],
  })
  assert.throws(
    () =>
      exportTailwindV4(customCollision.schemes.light, customCollision.schemes.dark, {
        customColorsLight: customCollision.customColors.light,
        customColorsDark: customCollision.customColors.dark,
      }),
    /Token key collision in exportTailwindV4/
  )

  const derivedCollision = createTheme({
    sourceHex: '#2563EB',
    customColors: [
      { name: 'foo', sourceHex: '#FF0000' },
      { name: 'fooContainer', sourceHex: '#00FF00' },
    ],
  })
  assert.throws(() => derivedCollision.export('tailwind'), /Token key collision in exportTailwindV4/)
})

test('exportTailwindV4 rejects custom color names that are not CSS idents', () => {
  const theme = createTheme('#2563EB')
  for (const name of IllegalCustomNames) {
    const color = illegalCustom(name)
    assert.throws(
      () =>
        exportTailwindV4(theme.schemes.light, theme.schemes.dark, {
          customColorsLight: [color],
          customColorsDark: [color],
        }),
      (error: unknown) => {
        assert.ok(error instanceof Error)
        assert.ok(error.message.includes(name), error.message)
        return true
      }
    )
  }
})

test('exportTailwindV4 keeps a brandBlue custom color', () => {
  const theme = createTheme({
    sourceHex: '#2563EB',
    customColors: [{ name: 'brandBlue', sourceHex: '#1D4ED8' }],
  })
  const tw = theme.export('tailwind')
  assert.match(tw, /--color-brand-blue:/)
  assert.match(tw, /--md-custom-color-brand-blue/)
})

test('exportTailwindV4 omits the Tailwind entry unless includeTailwindEntry is true', () => {
  const theme = createTheme('#2563EB')
  const tw = exportTailwindV4(theme.schemes.light, theme.schemes.dark)
  assert.equal(tw.includes('@import'), false)
  assert.equal(tw.includes('@custom-variant'), false)
  assert.match(tw, /^\/\* Tailwind CSS v4 Theme Extension \*\/\n@theme \{/)

  const withEntry = theme.export('tailwind', { includeTailwindEntry: true })
  assert.ok(withEntry.includes('@import "tailwindcss";'))
  assert.ok(withEntry.includes('@custom-variant dark (&:where(.dark, .dark *));'))
  const importAt = withEntry.indexOf('@import "tailwindcss";')
  const variantAt = withEntry.indexOf('@custom-variant dark (&:where(.dark, .dark *));')
  const themeAt = withEntry.indexOf('@theme {')
  assert.ok(importAt >= 0 && variantAt > importAt && themeAt > variantAt)
})
