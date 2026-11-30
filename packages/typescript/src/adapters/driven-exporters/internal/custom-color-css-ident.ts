import { kebabCase } from './kebab-case.ts'

const CustomColorCssIdentPattern = /^[a-z][a-z0-9-]*$/

export function customColorCssIdent(name: string): string {
  const ident = kebabCase(name)
  if (!ident) {
    throw new Error(`Invalid custom color name: "${name}". Expected at least one alphanumeric word.`)
  }
  if (!CustomColorCssIdentPattern.test(ident)) {
    throw new Error(
      `Invalid custom color name: "${name}". Expected a CSS ident matching ^[a-z][a-z0-9-]*$ after kebab-case.`
    )
  }
  return ident
}
