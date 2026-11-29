# @sandlada/okyct

OKYCT 感知色彩模型与自发光动态配色引擎（TypeScript 核心实现）。`@sandlada/okyct` 已发布至 NPM，版本以本目录 `package.json` 为准。

## 核心特性

- **OKYCT 色彩模型**：OKLab 极坐标色相角 $H$ 与色度 $C$，结合锚定 CIE 1931 相对亮度 $Y$ 的视明度 $T \in [0, 100]$。
- **牛顿切线求解器**：单变量解析导数迭代，无外部运行时依赖。
- **Cusp 尖峰折返**：sRGB / Display P3 色域映射。映射后的 sRGB hex 色相稳定是预算：浮点 cusp 收纳 $\Delta H < 0.1^\circ$，8-bit hex 量化 $\Delta H \le 0.5^\circ$。
- **OKLCH 导出**：`okyctToOklchCss` 是未映射的 CSS Color 4 字符串，不压入 sRGB 或 Display P3。`okyctToHex` / `okyctToRgb` 会做色域映射。
- **自发光显示优化**：支持 `oled-true-black`、`amoled-anti-smear`、`micro-oled-xr` 预设及蓝光防烧屏约束。
- **对比度求解**：WCAG 2.1 的 Tone 求解是对比度比值的闭式反演。APCA 的 Tone 求解是本库轮廓：闭式估计后按整数 Tone 步进修正，并用 `Math.round` 将 Lc 取整，同时简化 Tone/Y。这条路径不是纯 $O(1)$ 闭式。
- **MD3 Tokens 导出**：按需生成精简 Tokens，支持 CSS Variables、Tailwind v4、W3C Design Tokens 与 TypeScript。

## 快速使用

```typescript
import { createTheme, exportTheme, TokenExportFormats } from '@sandlada/okyct'

const theme = createTheme('#3B82F6', {
  variant: 'tonalSpot',
  contrastLevel: 0,
  panelType: 'amoled-anti-smear',
})

const css = exportTheme(theme, {
  format: TokenExportFormats.CssVariables,
})
```

`scheme()`、`tokens()`、`auditContrast()` 与 `analyzeEmissive()` 在省略 `mode` 时默认为 `'dark'`。

### 导出入口

- `@sandlada/okyct`：统一公共 API
- `@sandlada/okyct/domain`：纯色度学数学核与对比度/色域服务
- `@sandlada/okyct/ports`：输入/输出契约边界
- `@sandlada/okyct/application`：调色板、动态配色方案与 N 层叠加用例
- `@sandlada/okyct/adapters`：物理模型、导出器、图像量化与函数式算子

## 开发与许可证

- **开发与测试**：参阅 [CONTRIBUTING.md](../../CONTRIBUTING.md)
- **许可证**：[MIT](./LICENSE)
