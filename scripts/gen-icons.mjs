// Genera los iconos PNG de la PWA a partir de un SVG (espiga).
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/icons')
await mkdir(outDir, { recursive: true })

const BG = '#10221a'
const FG = '#f2c94c'

// Espiga de gramínea: tallo y granos.
const bascula = (s) => {
  const granos = [0, 1, 2, 3, 4].map((i) => `
      <ellipse cx="${-42}" cy="${70 + i * 52}" rx="34" ry="20" transform="rotate(-35 -42 ${70 + i * 52})" fill="${FG}"/>
      <ellipse cx="${42}" cy="${70 + i * 52}" rx="34" ry="20" transform="rotate(35 42 ${70 + i * 52})" fill="${FG}"/>`).join('')
  return `<g transform="translate(256 ${256 - 175 * s}) scale(${s})">
    <ellipse cx="0" cy="30" rx="20" ry="34" fill="${FG}"/>${granos}
    <rect x="-7" y="40" width="14" height="320" rx="7" fill="${FG}"/>
  </g>`
}

const svgNormal = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="${BG}"/>${bascula(1)}</svg>`
const svgMaskable = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${BG}"/>${bascula(0.78)}</svg>`

async function png(svg, size, name) {
  const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer()
  await writeFile(resolve(outDir, name), buf)
  console.log('  ✓', name)
}

console.log('Generando iconos en public/icons/ …')
await png(svgNormal, 192, 'icon-192.png')
await png(svgNormal, 512, 'icon-512.png')
await png(svgNormal, 180, 'apple-touch-icon.png')
await png(svgMaskable, 192, 'icon-maskable-192.png')
await png(svgMaskable, 512, 'icon-maskable-512.png')
console.log('Hecho.')
