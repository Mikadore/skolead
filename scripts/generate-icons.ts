/**
 * Generates PWA icon PNGs into public/icons/ from the white ŠkoLead mark
 * (public/brand/skolead-mark.png) on an Emerald Green (#0E3A2F) background.
 * Run with: pnpm tsx scripts/generate-icons.ts
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const outDir = path.resolve(process.cwd(), 'public/icons')
const markPath = path.resolve(process.cwd(), 'public/brand/skolead-mark.png')

const background = (rounded: boolean) => `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="#0E3A2F"/>
</svg>
`

/** The mark spans `scale` of the icon width; maskable icons keep it in the safe zone. */
async function icon(rounded: boolean, scale: number) {
  const mark = await sharp(markPath)
    .resize({ width: Math.round(512 * scale) })
    .toBuffer()
  return sharp(Buffer.from(background(rounded))).composite([{ input: mark, gravity: 'center' }])
}

async function main(): Promise<void> {
  await mkdir(outDir, { recursive: true })

  const outputs: Array<{ name: string; rounded: boolean; scale: number; size: number }> = [
    { name: 'icon-192.png', rounded: true, scale: 0.66, size: 192 },
    { name: 'icon-512.png', rounded: true, scale: 0.66, size: 512 },
    { name: 'icon-maskable-192.png', rounded: false, scale: 0.56, size: 192 },
    { name: 'icon-maskable-512.png', rounded: false, scale: 0.56, size: 512 },
  ]

  for (const output of outputs) {
    const base = await (await icon(output.rounded, output.scale)).png().toBuffer()
    const png = await sharp(base).resize(output.size, output.size).png().toBuffer()
    await writeFile(path.join(outDir, output.name), png)
    console.log(`[icons] wrote ${output.name} (${output.size}x${output.size})`)
  }
}

main().catch((error) => {
  console.error('[icons] generation failed:', error)
  process.exit(1)
})
