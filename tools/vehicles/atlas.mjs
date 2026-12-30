// atlas.mjs <panel.png> <name.png> <becak.webp>: both panels in one picture
import sharp from 'sharp'; const [, , a, b, o] = process.argv; await sharp({ create: { width: 1024, height: 768, channels: 3, background: '#000' } }).composite([{ input: a, top: 0, left: 0 }, { input: b, top: 512, left: 0 }]).webp({ quality: 86 }).toFile(o);
