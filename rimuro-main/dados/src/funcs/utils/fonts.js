import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'

// Garante que o sharp (SVG/texto) encontre as fontes empacotadas em dados/fonts,
// mesmo em Termux/VPS sem fontes instaladas no sistema.

const FONT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../fonts')

export const FONT_FAMILY = 'Liberation Sans'

export function setupFonts() {
  if (globalThis.__rimuruFontsReady) return
  try {
    const conf = path.join(os.tmpdir(), 'rimuru-fonts.conf')
    const cache = path.join(os.tmpdir(), 'rimuru-fontcache')
    fs.mkdirSync(cache, { recursive: true })
    fs.writeFileSync(conf,
      `<?xml version="1.0"?>\n<!DOCTYPE fontconfig SYSTEM "fonts.dtd">\n<fontconfig>\n  <dir>${FONT_DIR}</dir>\n  <cachedir>${cache}</cachedir>\n</fontconfig>\n`)
    process.env.FONTCONFIG_FILE = conf
  } catch (e) {
    console.error('[FONTS] Não foi possível configurar as fontes:', e.message)
  }
  globalThis.__rimuruFontsReady = true
}
