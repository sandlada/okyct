import { trimAsciiWhitespace } from '../domain/index.ts'
import type { SystemColorToken } from '../ports/index.ts'
import {
  SchemeTokenRoleMap,
  type SchemeRoleKind,
} from './internal/scheme-token-role-map.ts'

export type { SchemeRoleKind }

export function lookupSchemeTokenRoleKind(key: string): SchemeRoleKind | undefined {
  const direct = readSchemeTokenRoleKind(key)
  if (direct !== undefined) return direct
  const camel = toCamelCaseTokenKey(key)
  if (camel === key) return undefined
  return readSchemeTokenRoleKind(camel)
}

function readSchemeTokenRoleKind(key: string): SchemeRoleKind | undefined {
  if (!Object.hasOwn(SchemeTokenRoleMap, key)) return undefined
  return SchemeTokenRoleMap[key as SystemColorToken].kind
}

function toCamelCaseTokenKey(key: string): string {
  const stripped = trimAsciiWhitespace(key).replace(/^-+/, '')
  const parts = splitTokenWords(stripped)
  if (parts.length === 0) return ''
  let camel = parts[0].toLowerCase()
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i]
    camel += part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
  }
  return camel
}

function splitTokenWords(input: string): string[] {
  let spaced = ''
  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i)
    if (i > 0) {
      const prev = input.charAt(i - 1)
      const next = i + 1 < input.length ? input.charAt(i + 1) : ''
      const camelBoundary = (isAsciiLower(prev) || isAsciiDigit(prev)) && isAsciiUpper(ch)
      const acronymBoundary = isAsciiUpper(prev) && isAsciiUpper(ch) && isAsciiLower(next)
      if (camelBoundary || acronymBoundary) spaced += ' '
    }
    spaced += ch
  }

  const parts: string[] = []
  let current = ''
  for (let i = 0; i < spaced.length; i++) {
    const ch = spaced.charAt(i)
    if (isTokenSeparator(ch)) {
      if (current.length > 0) {
        parts.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current.length > 0) parts.push(current)
  return parts
}

function isAsciiUpper(ch: string): boolean {
  return ch >= 'A' && ch <= 'Z'
}

function isAsciiLower(ch: string): boolean {
  return ch >= 'a' && ch <= 'z'
}

function isAsciiDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9'
}

function isTokenSeparator(ch: string): boolean {
  return ch === '-' || ch === '_' || ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f'
}
