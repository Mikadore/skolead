/**
 * Generates PWA icon PNGs from inline SVG sources into public/icons/.
 * Run with: pnpm tsx scripts/generate-icons.ts
 *
 * Colors follow the brand palette: Emerald Green #0E3A2F, Electric Green
 * #78FAAE. Replace the SVG content with final brand artwork when available.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const outDir = path.resolve(process.cwd(), 'public/icons')

const regularSvg = (size: number) => `
<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="112" fill="#0E3A2F"/>
  <path d="M104 344 L216 208 L288 280 L408 136" stroke="#78FAAE" stroke-width="44"
    fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="408" cy="136" r="30" fill="#78FAAE"/>
</svg>
`

// Maskable icons need a full-bleed background and content within the safe
// zone (center ~80%).
const maskableSvg = (size: number) => `
<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" fill="#0E3A2F"/>
  <path d="M136 344 L228 236 L284 292 L384 176" stroke="#78FAAE" stroke-width="40"
    fill="none" stroke-linecap="round" stroke-linejoin="round" transform="scale(0.8) translate(64 64)"/>
  <circle cx="384" cy="176" r="26" fill="#78FAAE" transform="scale(0.8) translate(64 64)"/>
</svg>
`

async function main(): Promise<void> {
  await mkdir(outDir, { recursive: true })

  const outputs: Array<{ name: string; svg: string; size: number }> = [
    { name: 'icon-192.png', svg: regularSvg(512), size: 192 },
    { name: 'icon-512.png', svg: regularSvg(512), size: 512 },
    { name: 'icon-maskable-192.png', svg: maskableSvg(512), size: 192 },
    { name: 'icon-maskable-512.png', svg: maskableSvg(512), size: 512 },
  ]

  for (const output of outputs) {
    const png = await sharp(Buffer.from(output.svg))
      .resize(output.size, output.size)
      .png()
      .toBuffer()
    await writeFile(path.join(outDir, output.name), png)
    console.log(`[icons] wrote ${output.name} (${output.size}x${output.size})`)
  }
}

main().catch((error) => {
  console.error('[icons] generation failed:', error)
  process.exit(1)
})
