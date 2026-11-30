# 贡献指南

## 1. 环境准备

- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 12.18.0`

安装依赖（仓库根目录执行）：
```bash
pnpm install
```

---

## 2. pnpm 工作区指令

所有指令均在**仓库根目录**执行，严禁跨目录穿透：

| 用途 | 指令 | 说明 |
| --- | --- | --- |
| **启动开发服务器** | `pnpm dev` | 启动 OKYCT Studio 前端站点（`http://localhost:3000`） |
| **启动 Dev-App** | `pnpm dev:app` | 启动开发合规验真工作台（`http://localhost:3001`） |
| **完整构建** | `pnpm build` | 依序构建核心引擎、前端站点与 dev-app |
| **仅构建核心引擎** | `pnpm build:core` | 编译 `@sandlada/okyct` |
| **构建 C# 核心** | `pnpm build:csharp` | 使用 .NET 10 SDK 编译 `Sandlada.Okyct` |
| **验证 C# 核心** | `pnpm test:csharp` | 校验 TypeScript 基准数据并执行 C# 测试 |
| **仅构建前端站点** | `pnpm build:site` | 构建 `@sandlada/site`（输出至 `packages/site/dist/`） |
| **仅构建 Dev-App** | `pnpm build:dev-app` | 构建 `@sandlada/dev-app`（输出至 `packages/dev-app/dist/`） |
| **预览构建产物** | `pnpm preview` | 本地静态预览生产构建结果 |
| **类型检查** | `pnpm lint` / `pnpm typecheck` | 执行全库 TypeScript 检查 (`tsc --noEmit`) |
| **清理构建产物** | `pnpm clean` | 清理所有 `dist/` 目录 |

---

## 3. 提交前验证

提交代码或发起 PR 前，必须确保以下检查无任何报错：

```bash
pnpm lint   # 类型检查必须全绿
pnpm build  # 构建产物必须无错误
pnpm --filter @sandlada/okyct test   # 核心引擎测试必须通过
```

核心包 `@sandlada/okyct` 的 lint、build、test 都从仓库根目录执行：`pnpm --filter @sandlada/okyct lint`、`pnpm --filter @sandlada/okyct build`、`pnpm --filter @sandlada/okyct test`。IIFE 测试读取构建产物，须先 build 再 test。

架构、分层与代码规范详见 [AGENTS.md](./AGENTS.md)。
