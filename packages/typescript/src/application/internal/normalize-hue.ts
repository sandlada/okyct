export function normalizeHue(degrees: number): number {
  if (!Number.isFinite(degrees)) {
    throw new Error(`Invalid hue angle: ${String(degrees)}. Expected a finite number.`)
  }
  const mod = degrees % 360
  return mod < 0 ? mod + 360 : mod
}
