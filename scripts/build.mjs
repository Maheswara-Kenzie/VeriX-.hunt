import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
await Promise.all(['src', 'public'].map(async (dir) => {
  await rm(`dist/${dir}`, { recursive: true, force: true });
  await cp(dir, `dist/${dir}`, { recursive: true });
}));
const html = (await readFile('index.html', 'utf8')).replace('./dist/styles.css', './styles.css');
await writeFile('dist/index.html', html);
