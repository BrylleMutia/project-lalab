import { readFile, writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';

const source = await readFile(new URL('../assets/lalab-mark.svg', import.meta.url), 'utf8');
const monochrome = await readFile(
  new URL('../assets/lalab-mark-monochrome.svg', import.meta.url),
  'utf8',
);

const outputs = [
  ['../assets/images/lalab-icon.png', source, 1024],
  ['../assets/images/lalab-android-foreground.png', source, 1024],
  ['../assets/images/lalab-android-monochrome.png', monochrome, 432],
  ['../assets/images/lalab-splash.png', source, 512],
  ['../assets/images/lalab-favicon.png', source, 64],
  ['../assets/images/lalab-notification.png', monochrome, 96],
];

for (const [relativePath, svg, width] of outputs) {
  const rendered = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
  }).render();
  await writeFile(new URL(relativePath, import.meta.url), rendered.asPng());
}
