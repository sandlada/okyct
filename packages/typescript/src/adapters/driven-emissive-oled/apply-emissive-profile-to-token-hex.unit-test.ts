import test from 'node:test'
import assert from 'node:assert/strict'
import { applyEmissiveProfileToTokenHex } from './apply-emissive-profile-to-token-hex.ts'

test('applyEmissiveProfileToTokenHex transforms tokens per panel profile and rejects invalid profiles', () => {
  const xrText = applyEmissiveProfileToTokenHex('onSurface', '#FFFFFF', {
    profile: 'micro-oled-xr',
  })
  assert.match(xrText, /^#[0-9a-f]{6}$/i)
  assert.notEqual(xrText, '#FFFFFF')

  assert.throws(
    () => applyEmissiveProfileToTokenHex('surface', '#000000', { profile: 'invalid' as never }),
    /Invalid emissive profile/
  )
})

test('applyEmissiveProfileToTokenHex classifies micro-oled roles from the scheme map', () => {
  const options = { profile: 'micro-oled-xr' as const, antiFringing: true }
  const accent = applyEmissiveProfileToTokenHex('primary', '#FF0000', options)
  assert.equal(accent, '#ee392b')

  for (const key of ['secondary', 'primaryContainer', 'primary-container', 'brandBlue']) {
    assert.equal(applyEmissiveProfileToTokenHex(key, '#FF0000', options), accent, key)
  }

  for (const key of [
    'onPrimary',
    'surfaceContainer',
    'onBrand',
    'on-brand',
    'brandSurface',
    'outline',
    'outlineVariant',
    'outline-variant',
  ]) {
    assert.equal(applyEmissiveProfileToTokenHex(key, '#FF0000', options), '#ff0000', key)
  }
})
