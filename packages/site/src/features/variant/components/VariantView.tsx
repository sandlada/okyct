import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  FileJson,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/store.ts'
import { useI18n } from '../../../i18n/index.tsx'
import {
  BuiltInVariantNames,
  StandardTones,
  createPalettesFromSource,
  getBuiltInVariant,
  resolvePaletteVariant,
  type ChromaRule,
  type HueRule,
  type PaletteRoleRule,
  type PaletteVariant,
  type ResolvedVariantCoordinates,
} from '../../../color/palettes.ts'
import { hexToOkyct, okyctToHex } from '../../../color/math.ts'
import {
  removeExtraRole,
  renameVariant,
  setVariant,
  updateVariantRole,
  upsertExtraRole,
  type PaletteRoleName,
} from '../../studio/slice.ts'

const CoreRoleNames: readonly PaletteRoleName[] = [
  'primary',
  'secondary',
  'tertiary',
  'neutral',
  'neutralVariant',
] as const

const SemanticRoleNames: readonly PaletteRoleName[] = [
  'error',
  'warning',
  'success',
  'info',
] as const

const AllStandardRoleNames: readonly PaletteRoleName[] = [
  ...CoreRoleNames,
  ...SemanticRoleNames,
] as const

const RoleDisplayNames: Record<PaletteRoleName, { readonly en: string; readonly 'zh-Hant': string }> = {
  primary: { en: 'Primary', 'zh-Hant': 'Primary 主色' },
  secondary: { en: 'Secondary', 'zh-Hant': 'Secondary 輔色' },
  tertiary: { en: 'Tertiary', 'zh-Hant': 'Tertiary 第三色' },
  neutral: { en: 'Neutral', 'zh-Hant': 'Neutral 中性' },
  neutralVariant: { en: 'Neutral Variant', 'zh-Hant': 'Neutral Variant 中性變體' },
  error: { en: 'Error', 'zh-Hant': 'Error 錯誤' },
  warning: { en: 'Warning', 'zh-Hant': 'Warning 警告' },
  success: { en: 'Success', 'zh-Hant': 'Success 成功' },
  info: { en: 'Info', 'zh-Hant': 'Info 資訊' },
}

function getDefaultParametricRule(): PaletteRoleRule {
  return {
    kind: 'parametric',
    hue: { mode: 'offset', degrees: 0 },
    chroma: { mode: 'scale', factor: 1, min: 0.1 },
  }
}

function getRuleHueMode(rule: PaletteRoleRule): string {
  return rule.kind === 'hex' ? 'hex' : rule.hue.mode
}

function formatDefineVariantSnippet(variant: PaletteVariant): string {
  const serialized = JSON.stringify(
    {
      id: variant.id,
      name: variant.name,
      roles: variant.roles,
      ...(variant.extras && Object.keys(variant.extras).length > 0 ? { extras: variant.extras } : {}),
    },
    null,
    2,
  )
  return `import { defineVariant } from '@sandlada/okyct'\n\nexport const CustomVariant = defineVariant(${serialized})\n`
}

interface PolarHueWheelProps {
  sourceHue: number
  variant: PaletteVariant
  resolved: ResolvedVariantCoordinates | null
}

function PolarHueWheel({ sourceHue, variant, resolved }: PolarHueWheelProps) {
  const size = 240
  const center = size / 2
  const radius = 84

  const pointForHue = (hue: number, r = radius) => {
    const rad = ((hue - 90) * Math.PI) / 180
    return {
      x: center + r * Math.cos(rad),
      y: center + r * Math.sin(rad),
    }
  }

  const allEntries = useMemo(() => {
    if (!resolved) {
      return []
    }
    const items: {
      key: string
      hue: number
      chroma: number
      mode: string
      relativeTo?: string
      isExtra: boolean
    }[] = []
    for (const role of AllStandardRoleNames) {
      const coord = resolved.roles[role]
      const rule = variant.roles[role]
      items.push({
        key: role,
        hue: coord.hue,
        chroma: coord.chroma,
        mode: getRuleHueMode(rule),
        relativeTo: rule.kind === 'parametric' && rule.hue.mode === 'relativeTo' ? rule.hue.role : undefined,
        isExtra: false,
      })
    }
    for (const [name, rule] of Object.entries(variant.extras ?? {})) {
      const coord = resolved.extras[name]
      if (!coord) {
        continue
      }
      items.push({
        key: name,
        hue: coord.hue,
        chroma: coord.chroma,
        mode: getRuleHueMode(rule),
        relativeTo: rule.kind === 'parametric' && rule.hue.mode === 'relativeTo' ? rule.hue.role : undefined,
        isExtra: true,
      })
    }
    return items
  }, [resolved, variant])

  const entryByKey = useMemo(
    () => new Map(allEntries.map((item) => [item.key, item])),
    [allEntries],
  )

  const seedPt = pointForHue(sourceHue, radius + 16)

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[240px] mx-auto select-none"
      aria-label="Polar hue wheel"
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className="text-neutral-200 dark:text-neutral-800"
      />
      <circle
        cx={center}
        cy={center}
        r={radius * 0.62}
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 3"
        strokeWidth={1}
        className="text-neutral-200 dark:text-neutral-800"
      />

      {/* Seed indicator */}
      <line
        x1={center}
        y1={center}
        x2={seedPt.x}
        y2={seedPt.y}
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="2 2"
        className="text-neutral-400 dark:text-neutral-600"
      />
      <circle
        cx={seedPt.x}
        cy={seedPt.y}
        r={4}
        className="fill-neutral-900 dark:fill-neutral-100"
      />

      {/* Dependency lines for relativeTo */}
      {allEntries.map((entry) => {
        if (!entry.relativeTo) {
          return null
        }
        const target = entryByKey.get(entry.relativeTo)
        if (!target) {
          return null
        }
        const from = pointForHue(target.hue, target.isExtra ? radius * 0.62 : radius)
        const to = pointForHue(entry.hue, entry.isExtra ? radius * 0.62 : radius)
        return (
          <line
            key={`dep-${entry.key}-${entry.relativeTo}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="currentColor"
            strokeWidth={1.25}
            strokeDasharray="3 2"
            className="text-sky-500/80 dark:text-sky-400/80"
          />
        )
      })}

      {/* Role markers */}
      {allEntries.map((entry) => {
        const r = entry.isExtra ? radius * 0.62 : radius
        const pt = pointForHue(entry.hue, r)
        const swatchHex = okyctToHex({
          h: entry.hue,
          c: Math.max(0.06, entry.chroma),
          t: 55,
        })
        const isFixed = entry.mode === 'fixed'
        const isRelative = entry.mode === 'relativeTo'
        return (
          <g key={entry.key}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={entry.isExtra ? 6 : 7}
              fill={swatchHex}
              stroke="currentColor"
              strokeWidth={isFixed ? 2.5 : isRelative ? 2 : 1.5}
              strokeDasharray={isRelative ? '2 1.5' : undefined}
              className={
                isFixed
                  ? 'text-amber-500'
                  : isRelative
                    ? 'text-sky-500'
                    : 'text-white dark:text-neutral-950'
              }
            />
            <title>
              {`${entry.key} (${entry.mode}): ${entry.hue.toFixed(1)}°, C=${entry.chroma.toFixed(3)}`}
            </title>
          </g>
        )
      })}
    </svg>
  )
}

interface RoleRuleEditorProps {
  roleName: string
  rule: PaletteRoleRule
  availableRoles: readonly string[]
  onChange: (nextRule: PaletteRoleRule) => void
  onRemove?: () => void
  onRename?: (nextName: string) => void
  rampHexes?: readonly string[]
  isZh: boolean
}

function RoleRuleEditor({
  roleName,
  rule,
  availableRoles,
  onChange,
  onRemove,
  onRename,
  rampHexes,
  isZh,
}: RoleRuleEditorProps) {
  const [draftName, setDraftName] = useState(roleName)
  const otherRoles = availableRoles.filter((r) => r !== roleName)

  const handleKindChange = (kind: 'parametric' | 'hex') => {
    if (kind === 'hex') {
      onChange({ kind: 'hex', hex: '#D92D20', harmonize: false })
    } else {
      onChange(getDefaultParametricRule())
    }
  }

  const handleHueModeChange = (mode: HueRule['mode']) => {
    if (rule.kind !== 'parametric') {
      return
    }
    if (mode === 'offset') {
      onChange({ ...rule, hue: { mode: 'offset', degrees: 0 } })
    } else if (mode === 'fixed') {
      onChange({ ...rule, hue: { mode: 'fixed', hue: 210 } })
    } else {
      onChange({
        ...rule,
        hue: { mode: 'relativeTo', role: otherRoles[0] ?? 'primary', degrees: 30 },
      })
    }
  }

  const handleChromaModeChange = (mode: ChromaRule['mode']) => {
    if (rule.kind !== 'parametric') {
      return
    }
    if (mode === 'scale') {
      onChange({ ...rule, chroma: { mode: 'scale', factor: 1, min: 0.1 } })
    } else if (mode === 'fixed') {
      onChange({ ...rule, chroma: { mode: 'fixed', chroma: 0.14 } })
    } else if (mode === 'neutral') {
      onChange({ ...rule, chroma: { mode: 'neutral', warmBase: 0.018, coolBase: 0.014 } })
    } else {
      onChange({
        ...rule,
        chroma: { mode: 'relativeTo', role: otherRoles[0] ?? 'primary', factor: 0.85, min: 0.08 },
      })
    }
  }

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-3.5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {onRename ? (
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={() => {
                const trimmed = draftName.trim().replace(/[^a-zA-Z0-9_-]/g, '')
                if (trimmed && trimmed !== roleName) {
                  onRename(trimmed)
                } else {
                  setDraftName(roleName)
                }
              }}
              className="px-2 py-0.5 text-xs font-mono font-semibold rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-neutral-900 dark:text-neutral-100 w-28"
            />
          ) : (
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              {RoleDisplayNames[roleName as PaletteRoleName]?.[isZh ? 'zh-Hant' : 'en'] ?? roleName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={rule.kind}
            onChange={(e) => handleKindChange(e.target.value as 'parametric' | 'hex')}
            className="text-xs rounded-md border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-2 py-1 text-neutral-800 dark:text-neutral-200"
          >
            <option value="parametric">{isZh ? '參數規則' : 'Parametric'}</option>
            <option value="hex">{isZh ? '指定 Hex' : 'Hex'}</option>
          </select>

          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="p-1 rounded-md text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              title={isZh ? '移除擴展角色' : 'Remove extra role'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {rule.kind === 'hex' ? (
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
            <span>Hex</span>
            <input
              type="color"
              value={rule.hex}
              onChange={(e) => onChange({ ...rule, hex: e.target.value })}
              className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
            />
            <input
              type="text"
              value={rule.hex}
              onChange={(e) => onChange({ ...rule, hex: e.target.value })}
              className="w-24 px-2 py-1 text-xs font-mono rounded border border-neutral-300 dark:border-neutral-700 bg-transparent"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={rule.harmonize ?? false}
              onChange={(e) => onChange({ ...rule, harmonize: e.target.checked })}
              className="rounded border-neutral-300 dark:border-neutral-700"
            />
            <span>{isZh ? '和諧化' : 'Harmonize'}</span>
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Hue Rule */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {isZh ? '色相規則 (Hue)' : 'Hue rule'}
              </span>
              <select
                value={rule.hue.mode}
                onChange={(e) => handleHueModeChange(e.target.value as HueRule['mode'])}
                className="text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-0.5"
              >
                <option value="offset">offset</option>
                <option value="fixed">fixed</option>
                <option value="relativeTo">relativeTo</option>
              </select>
            </div>

            {rule.hue.mode === 'offset' && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rule.hue.degrees}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      hue: { mode: 'offset', degrees: Number(e.target.value) },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums">
                  {rule.hue.degrees > 0 ? `+${rule.hue.degrees}°` : `${rule.hue.degrees}°`}
                </span>
              </div>
            )}

            {rule.hue.mode === 'fixed' && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={359}
                  step={1}
                  value={rule.hue.hue}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      hue: { mode: 'fixed', hue: Number(e.target.value) },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums">
                  {rule.hue.hue}°
                </span>
              </div>
            )}

            {rule.hue.mode === 'relativeTo' && (
              <div className="flex items-center gap-2">
                <select
                  value={rule.hue.role}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      hue: {
                        mode: 'relativeTo',
                        role: e.target.value,
                        degrees: rule.hue.mode === 'relativeTo' ? rule.hue.degrees : 0,
                      },
                    })
                  }
                  className="text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-1 max-w-[100px]"
                >
                  {otherRoles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rule.hue.degrees}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      hue: {
                        mode: 'relativeTo',
                        role: rule.hue.mode === 'relativeTo' ? rule.hue.role : 'primary',
                        degrees: Number(e.target.value),
                      },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-11 text-right text-xs font-mono tabular-nums">
                  {rule.hue.degrees > 0 ? `+${rule.hue.degrees}°` : `${rule.hue.degrees}°`}
                </span>
              </div>
            )}
          </div>

          {/* Chroma Rule */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {isZh ? '色度規則 (Chroma)' : 'Chroma rule'}
              </span>
              <select
                value={rule.chroma.mode}
                onChange={(e) => handleChromaModeChange(e.target.value as ChromaRule['mode'])}
                className="text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-0.5"
              >
                <option value="scale">scale</option>
                <option value="fixed">fixed</option>
                <option value="neutral">neutral</option>
                <option value="relativeTo">relativeTo</option>
              </select>
            </div>

            {rule.chroma.mode === 'scale' && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={rule.chroma.factor}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      chroma: { ...rule.chroma, mode: 'scale', factor: Number(e.target.value) },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums">
                  ×{rule.chroma.factor.toFixed(2)}
                </span>
              </div>
            )}

            {rule.chroma.mode === 'fixed' && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={0.35}
                  step={0.005}
                  value={rule.chroma.chroma}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      chroma: { mode: 'fixed', chroma: Number(e.target.value) },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums">
                  {rule.chroma.chroma.toFixed(3)}
                </span>
              </div>
            )}

            {rule.chroma.mode === 'neutral' && (
              <div className="flex items-center gap-2 text-xs font-mono text-neutral-600 dark:text-neutral-300">
                <span>W:{rule.chroma.warmBase ?? 0.018}</span>
                <span>C:{rule.chroma.coolBase ?? 0.014}</span>
              </div>
            )}

            {rule.chroma.mode === 'relativeTo' && (
              <div className="flex items-center gap-2">
                <select
                  value={rule.chroma.role}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      chroma: {
                        mode: 'relativeTo',
                        role: e.target.value,
                        factor: rule.chroma.mode === 'relativeTo' ? rule.chroma.factor : 1,
                      },
                    })
                  }
                  className="text-xs rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 px-1.5 py-1 max-w-[100px]"
                >
                  {otherRoles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={rule.chroma.factor}
                  onChange={(e) =>
                    onChange({
                      ...rule,
                      chroma: {
                        ...rule.chroma,
                        mode: 'relativeTo',
                        role: rule.chroma.mode === 'relativeTo' ? rule.chroma.role : 'primary',
                        factor: Number(e.target.value),
                      },
                    })
                  }
                  className="flex-1 accent-neutral-900 dark:accent-neutral-100"
                />
                <span className="w-12 text-right text-xs font-mono tabular-nums">
                  ×{rule.chroma.factor.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {rampHexes && rampHexes.length > 0 && (
        <div className="grid grid-cols-13 gap-0.5 pt-1">
          {rampHexes.map((hex, idx) => (
            <div
              key={`${roleName}-tone-${StandardTones[idx]}`}
              className="h-4 rounded-[3px]"
              style={{ backgroundColor: hex }}
              title={`T${StandardTones[idx]}: ${hex}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function VariantView() {
  const dispatch = useAppDispatch()
  const { locale } = useI18n()
  const isZh = locale === 'zh-Hant'

  const variant = useAppSelector((state) => state.studio.variant)
  const sourceHex = useAppSelector((state) => state.studio.settledSourceHex)
  const harmonize = useAppSelector((state) => state.studio.harmonize)

  const [semanticsOpen, setSemanticsOpen] = useState(false)
  const [copiedMode, setCopiedMode] = useState<'json' | 'ts' | null>(null)
  const [jsonInput, setJsonInput] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [newExtraName, setNewExtraName] = useState('spark')

  const sourceHue = useMemo(() => hexToOkyct(sourceHex).h, [sourceHex])

  const resolution = useMemo(() => {
    try {
      const resolved = resolvePaletteVariant(sourceHex, variant, { harmonizeSemantics: harmonize })
      const palettes = createPalettesFromSource(sourceHex, {
        variant,
        harmonizeSemantics: harmonize,
      })
      return { resolved, palettes, error: null as string | null }
    } catch (err) {
      return {
        resolved: null,
        palettes: null,
        error: err instanceof Error ? err.message : String(err),
      }
    }
  }, [sourceHex, variant, harmonize])

  const availableRoles = useMemo(
    () => [...AllStandardRoleNames, ...Object.keys(variant.extras ?? {})],
    [variant.extras],
  )

  const isCustom = !(BuiltInVariantNames as readonly string[]).includes(variant.id)

  const handleCopy = async (mode: 'json' | 'ts') => {
    const text =
      mode === 'json'
        ? JSON.stringify(variant, null, 2)
        : formatDefineVariantSnippet(variant)
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMode(mode)
      setTimeout(() => setCopiedMode(null), 1600)
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
  }

  const handleImportJson = () => {
    setImportError(null)
    try {
      const parsed = JSON.parse(jsonInput) as PaletteVariant
      resolvePaletteVariant(sourceHex, parsed, { harmonizeSemantics: harmonize })
      dispatch(setVariant(parsed))
      setJsonInput('')
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleAddExtra = () => {
    const clean = newExtraName.trim().replace(/[^a-zA-Z0-9_-]/g, '')
    if (!clean) {
      return
    }
    dispatch(
      upsertExtraRole({
        name: clean,
        rule: {
          kind: 'parametric',
          hue: { mode: 'relativeTo', role: 'primary', degrees: 120 },
          chroma: { mode: 'fixed', chroma: 0.16 },
        },
      }),
    )
    setNewExtraName(`extra${Object.keys(variant.extras ?? {}).length + 2}`)
  }

  return (
    <div className="flex-1 p-3 sm:p-6 overflow-y-auto flex flex-col gap-5 sm:gap-6 bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 pb-24 md:pb-6 max-w-[1600px] mx-auto w-full">
      {/* Header & Template Loader */}
      <section className="flex flex-col gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={variant.name}
              onChange={(e) => dispatch(renameVariant({ name: e.target.value }))}
              className="text-base font-semibold bg-transparent border-b border-transparent focus:border-neutral-400 dark:focus:border-neutral-600 outline-none text-neutral-900 dark:text-neutral-100"
            />
            <span className="rounded-full px-2 py-0.5 text-[11px] font-mono bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
              {isCustom ? (isZh ? '自訂變體' : 'Custom') : variant.id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('json')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {copiedMode === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <FileJson className="w-3.5 h-3.5" />}
              <span>{isZh ? '複製 JSON' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy('ts')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {copiedMode === 'ts' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Code2 className="w-3.5 h-3.5" />}
              <span>{isZh ? '複製 defineVariant' : 'Copy TS'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {BuiltInVariantNames.map((name) => {
            const preset = getBuiltInVariant(name)
            const active = variant.id === preset.id
            return (
              <button
                key={name}
                type="button"
                onClick={() => dispatch(setVariant(preset))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                  active
                    ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{preset.name}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Error banner for cyclic / invalid dependencies */}
      {resolution.error && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <div className="flex flex-col gap-1">
            <span className="font-semibold">
              {isZh ? '變體依賴解析失敗（可能存在循環引用或無效角色）' : 'Variant dependency error'}
            </span>
            <span className="font-mono">{resolution.error}</span>
          </div>
        </div>
      )}

      {/* Main Grid: Polar Hue Wheel + Core Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4 flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {isZh ? '極座標色相分佈' : 'Polar Hue Wheel'}
          </h3>
          <PolarHueWheel
            sourceHue={sourceHue}
            variant={variant}
            resolved={resolution.resolved}
          />
          <div className="flex flex-wrap justify-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span>● offset</span>
            <span className="text-amber-600 dark:text-amber-400">● fixed</span>
            <span className="text-sky-600 dark:text-sky-400">◌ relativeTo</span>
          </div>
        </section>

        <section className="lg:col-span-8 flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {isZh ? '核心角色規則 (5)' : 'Core Role Rules (5)'}
          </h3>
          {CoreRoleNames.map((role) => (
            <RoleRuleEditor
              key={role}
              roleName={role}
              rule={variant.roles[role]}
              availableRoles={availableRoles}
              onChange={(rule) => dispatch(updateVariantRole({ role, rule }))}
              rampHexes={
                resolution.palettes
                  ? StandardTones.map((t) => resolution.palettes![role].tone(t))
                  : undefined
              }
              isZh={isZh}
            />
          ))}

          {/* Collapsible Semantic Roles */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setSemanticsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
            >
              {semanticsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              <span>{isZh ? '語義角色規則 (4)' : 'Semantic Role Rules (4)'}</span>
            </button>
            {semanticsOpen && (
              <div className="mt-3 flex flex-col gap-3">
                {SemanticRoleNames.map((role) => (
                  <RoleRuleEditor
                    key={role}
                    roleName={role}
                    rule={variant.roles[role]}
                    availableRoles={availableRoles}
                    onChange={(rule) => dispatch(updateVariantRole({ role, rule }))}
                    rampHexes={
                      resolution.palettes
                        ? StandardTones.map((t) => resolution.palettes![role].tone(t))
                        : undefined
                    }
                    isZh={isZh}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Extra Palettes Section */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {isZh ? '擴展調色盤 (Extras)' : 'Extra Palettes'}
          </h3>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newExtraName}
              onChange={(e) => setNewExtraName(e.target.value)}
              placeholder="spark"
              className="w-28 px-2.5 py-1 text-xs font-mono rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent"
            />
            <button
              type="button"
              onClick={handleAddExtra}
              className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-2.5 py-1 text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isZh ? '新增' : 'Add'}</span>
            </button>
          </div>
        </div>

        {Object.keys(variant.extras ?? {}).length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {isZh
              ? '尚未定義擴展調色盤，可點擊上方新增（例如 spark）。'
              : 'No extra palettes defined yet. Add one above (e.g. spark).'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(variant.extras ?? {}).map(([extraName, rule]) => (
              <RoleRuleEditor
                key={extraName}
                roleName={extraName}
                rule={rule}
                availableRoles={availableRoles}
                onChange={(nextRule) =>
                  dispatch(upsertExtraRole({ name: extraName, rule: nextRule }))
                }
                onRename={(nextName) =>
                  dispatch(
                    upsertExtraRole({
                      name: nextName,
                      previousName: extraName,
                      rule,
                    }),
                  )
                }
                onRemove={() => dispatch(removeExtraRole(extraName))}
                rampHexes={
                  resolution.palettes?.extras[extraName]
                    ? StandardTones.map((t) => resolution.palettes!.extras[extraName].tone(t))
                    : undefined
                }
                isZh={isZh}
              />
            ))}
          </div>
        )}
      </section>

      {/* JSON Import */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            {isZh ? '匯入變體 JSON' : 'Import Variant JSON'}
          </h3>
          <button
            type="button"
            onClick={handleImportJson}
            disabled={!jsonInput.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 px-2.5 py-1 text-xs font-medium disabled:opacity-40"
          >
            <Copy className="w-3 h-3" />
            <span>{isZh ? '套用 JSON' : 'Apply JSON'}</span>
          </button>
        </div>
        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          rows={3}
          placeholder='{"id":"custom","name":"Custom",...}'
          className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-2.5 text-xs font-mono"
        />
        {importError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-mono">{importError}</p>
        )}
      </section>
    </div>
  )
}
