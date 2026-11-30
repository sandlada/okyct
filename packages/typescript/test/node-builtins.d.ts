// Ambient Node types for test typechecking. This package does not depend on @types/node.

interface ImportMeta {
  readonly url: string
}

declare const process: {
  readonly argv: string[]
  exit(code?: number): never
}

declare const console: {
  error(...data: unknown[]): void
  log(...data: unknown[]): void
}

declare module 'node:test' {
  export interface TestContext {
    skip(message?: string): void
  }
  export interface TestFunction {
    (name: string, fn: (t: TestContext) => void | Promise<void>): void
    (name: string, options: object, fn: (t: TestContext) => void | Promise<void>): void
  }
  export const describe: TestFunction
  export const it: TestFunction
  export const test: TestFunction
  export default test
}

declare module 'node:assert/strict' {
  interface Assert {
    (value: unknown, message?: string | Error): asserts value
    ok(value: unknown, message?: string | Error): asserts value
    equal(actual: unknown, expected: unknown, message?: string | Error): void
    notEqual(actual: unknown, expected: unknown, message?: string | Error): void
    deepEqual(actual: unknown, expected: unknown, message?: string | Error): void
    match(value: string, regexp: RegExp, message?: string | Error): void
    throws(block: () => unknown, error?: unknown, message?: string | Error): void
  }
  const assert: Assert
  export default assert
}

declare module 'node:fs' {
  export interface Dirent {
    name: string
    isDirectory(): boolean
    isFile(): boolean
  }
  export function existsSync(path: string): boolean
  export function readFileSync(path: string, encoding: 'utf8'): string
  export function readdirSync(path: string, options: { withFileTypes: true }): Dirent[]
  const fs: {
    existsSync: typeof existsSync
    readFileSync: typeof readFileSync
    readdirSync: typeof readdirSync
  }
  export default fs
}

declare module 'node:path' {
  export function dirname(path: string): string
  export function join(...paths: string[]): string
  export function resolve(...paths: string[]): string
  export function basename(path: string, suffix?: string): string
  export function relative(from: string, to: string): string
  const path: {
    dirname: typeof dirname
    join: typeof join
    resolve: typeof resolve
    basename: typeof basename
    relative: typeof relative
  }
  export default path
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string
}

declare module 'node:vm' {
  export function createContext<T extends object>(context: T): T
  export function runInContext(
    code: string,
    contextifiedObject: object,
    options?: { filename?: string }
  ): unknown
  const vm: {
    createContext: typeof createContext
    runInContext: typeof runInContext
  }
  export default vm
}
