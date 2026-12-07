// Downloads the site photos from Pexels into public/images.
//
//   PowerShell:  $env:PEXELS_API_KEY="your-key"; npm run photos
//   macOS/Linux: PEXELS_API_KEY=your-key npm run photos
//
// Get a free key at https://www.pexels.com/api/. Existing files are kept unless you
// pass --force. Add --pick=2 to take the third search result instead of the first.
// Photographer credits are written to public/images/CREDITS.md.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const key = process.env.PEXELS_API_KEY;
if (!key) {
  console.error('Set PEXELS_API_KEY first. Free key: https://www.pexels.com/api/');
  process.exit(1);
}
const force = process.argv.includes('--force');
const pick = Number((process.argv.find((a) => a.startsWith('--pick=')) || '--pick=0').split('=')[1]) || 0;
const outDir = join(process.cwd(), 'public', 'images');

const shots = [
  { name: 'hero', query: 'residential houses street evening', size: 'large2x' },
  { name: 'door', query: 'front door keys house', size: 'landscape' },
  { name: 'notes', query: 'checking clipboard apartment inspection', size: 'landscape' },
  { name: 'coins', query: 'budget calculator notebook coins', size: 'landscape' },
  { name: 'compare', query: 'two houses neighborhood', size: 'landscape' },
  { name: 'room', query: 'bright living room interior', size: 'landscape' },
  { name: 'street', query: 'residential street houses', size: 'landscape' },
];

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

await mkdir(outDir, { recursive: true });
const credits = [];
for (const shot of shots) {
  const file = join(outDir, shot.name + '.jpg');
  if (!force && (await exists(file))) { console.log('keep   ' + shot.name + '.jpg'); continue; }
  const url = 'https://api.pexels.com/v1/search?orientation=landscape&per_page=8&query=' + encodeURIComponent(shot.query);
  const res = await fetch(url, { headers: { Authorization: key } });
  if (!res.ok) { console.error('FAIL   ' + shot.name + ': search returned ' + res.status); continue; }
  const data = await res.json();
  const photo = data.photos?.[Math.min(pick, (data.photos?.length ?? 1) - 1)];
  if (!photo) { console.error('FAIL   ' + shot.name + ': no results for "' + shot.query + '"'); continue; }
  const img = await fetch(photo.src[shot.size] || photo.src.large);
  if (!img.ok) { console.error('FAIL   ' + shot.name + ': download returned ' + img.status); continue; }
  await writeFile(file, Buffer.from(await img.arrayBuffer()));
  credits.push('- ' + shot.name + '.jpg: photo by ' + photo.photographer + ' on Pexels, ' + photo.url);
  console.log('saved  ' + shot.name + '.jpg (' + photo.photographer + ')');
}
if (credits.length) {
  await writeFile(join(outDir, 'CREDITS.md'), '# Photo credits\n\nPhotos from Pexels, used under the Pexels licence.\n\n' + credits.join('\n') + '\n', { flag: 'a' });
}
