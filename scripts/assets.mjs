import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {extname} from 'node:path';

export const read = path => readFileSync(path, 'utf8');
export const json = path => JSON.parse(read(path));
export const output = (path, data) => writeFileSync('public/' + path, typeof data === 'string' ? data : JSON.stringify(data));

const suffixes = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/avif': '.avif', 'image/svg+xml': '.svg',
  'image/webp': '.webp', 'image/gif': '.gif', 'image/x-icon': '.ico', 'font/woff2': '.woff2',
  'application/font-woff2': '.woff2', 'application/x-font-ttf': '.ttf'
};

export function importAssets() {
  for (const folder of ['public/data', 'public/assets', 'public/vendor']) mkdirSync(folder, {recursive:true});
  const index = {};
  for (const file of readdirSync('inspection').filter(name=>/^(?:additional-\d+|assets-\d+|[\w-]+-assets)\.json$/.test(name))) {
    for (const [url, record] of Object.entries(json('inspection/'+file))) {
      if (!Array.isArray(record) || !/^https:/.test(url)) continue;
      const [id,type] = record;
      if (!/^[0-9a-f]{16}$/.test(id)) continue;
      const ext = suffixes[type?.split(';')[0]] || extname(new URL(url).pathname).toLowerCase();
      if (!/^\.(?:avif|webp|png|svg|jpe?g|gif|ico|woff2?|ttf)$/.test(ext)) continue;
      const source = 'inspection/resources/' + id;
      if (!existsSync(source)) continue;
      index[url] = '/assets/' + id + ext;
      copyFileSync(source, 'public'+index[url]);
    }
  }
  output('data/assets.json',index);
  for (const name of ['products.json','routes.json']) copyFileSync('inspection/'+name, 'public/data/'+name);
  copyFileSync('node_modules/swiper/swiper-bundle.min.js','public/vendor/swiper.js');
  copyFileSync('node_modules/swiper/LICENSE','public/vendor/swiper-LICENSE.txt');
  return index;
}
