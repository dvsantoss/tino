// Gera favicon.ico, apple-icon.png e os ícones do manifest a partir dos SVGs desta pasta.
// Uso: node assets/brand/generate-icons.mjs <caminho-do-sharp> (o sharp vem do node_modules do Next)
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const sharp = createRequire(import.meta.url)(process.argv[2]);
const dir = dirname(fileURLToPath(import.meta.url));
const web = join(dir, '..', '..');
const detailed = readFileSync(join(dir, 'coin-detailed.svg'));
const PAPER = '#F2F1EE';

const png = (svg, size) => sharp(svg, { density: 1200 }).resize(size, size).png().toBuffer();

// ICO com PNGs embutidos (16 e 32px, versão detalhada a pedido do dev)
async function buildIco(sizes) {
  const images = await Promise.all(sizes.map((size) => png(detailed, size)));
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(sizes[i], entry);
    header.writeUInt8(sizes[i], entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(images[i].length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

writeFileSync(join(web, 'src/app/favicon.ico'), await buildIco([16, 32]));
copyFileSync(join(dir, 'coin-detailed.svg'), join(web, 'src/app/icon.svg'));

// Moeda a 70% do lado, centralizada sobre Papel: o recorte arredondado do iOS não corta a borda
const coin = await png(detailed, 126);
await sharp({ create: { width: 180, height: 180, channels: 4, background: PAPER } })
  .composite([{ input: coin, gravity: 'center' }])
  .png()
  .toFile(join(web, 'src/app/apple-icon.png'));

writeFileSync(join(web, 'public/icons/icon-192.png'), await png(detailed, 192));
writeFileSync(join(web, 'public/icons/icon-512.png'), await png(detailed, 512));
