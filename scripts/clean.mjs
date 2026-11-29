import fs from 'node:fs'

const directories = [
  'dist',
  'packages/site/dist',
  'packages/dev-app/dist',
  'packages/demo/dist',
  'packages/demo/.astro',
  'packages/typescript/dist',
]

for (const directory of directories) {
  fs.rmSync(directory, { recursive: true, force: true })
}
