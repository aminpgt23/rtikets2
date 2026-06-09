// scripts/generate-pwa-icons.js
// Jalankan sekali untuk generate logo-192.png dan logo-512.png dari logo.png
// Usage: node scripts/generate-pwa-icons.js
//
// Requires: npm install sharp

const sharp = require('sharp');
const path  = require('path');
const fs    = require('fs');

const src    = path.resolve(__dirname, '../src/logo.png');
const pubDir = path.resolve(__dirname, '../public');

if (!fs.existsSync(pubDir)) fs.mkdirSync(pubDir, { recursive: true });

async function generate() {
  for (const size of [192, 512]) {
    const dest = path.join(pubDir, `logo-${size}.png`);
    await sharp(src)
      .resize(size, size, { fit: 'contain', background: { r:255,g:255,b:255,alpha:1 } })
      .png()
      .toFile(dest);
    console.log(`✅ Generated ${dest}`);
  }
  console.log('\n🎉 Done! Pastikan file ada di /public/ sebelum build.');
}

generate().catch(console.error);
