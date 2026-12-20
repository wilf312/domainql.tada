// Stage only the runtime and Node SDL loader. The monorepo uses upstream workspace names.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
await mkdir('release/dist/chunks', { recursive: true });
await copyFile('LICENSE.md', 'release/LICENSE.md');
const files = [
  ['dist', 'gql-tada'],
  ['dist', 'gql-tada-testing'],
  ['dist', 'chunks/index-chunk', ['d.ts']],
  ['packages/internal/dist', 'gql-tada-internal'],
  ['packages/internal/dist', 'chunks/index-chunk', ['js', 'mjs']],
  ['packages/internal/dist', 'chunks/output-chunk', ['d.ts']],
];
for (const [dir, name, extensions = ['js', 'mjs', 'd.ts']] of files) {
  for (const extension of extensions) {
    const file = name + '.' + extension;
    const code = await readFile(dir + '/' + file, 'utf8');
    await writeFile(
      'release/dist/' + file,
      code
        .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
        .replace(/(['"])gql\.tada(?=['"/])/g, '$1domainql.tada')
    );
  }
}
