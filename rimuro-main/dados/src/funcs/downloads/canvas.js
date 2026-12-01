import sharp from '../utils/sharpLoader.js'
import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { tmpPath, keepTemporarily, TMP_DIR } from '../utils/ytdlp.js'
import { setupFonts, FONT_FAMILY } from '../utils/fonts.js'

// Gerador de imagens 100% local (sharp + ffmpeg), sem API externa.

setupFonts()

const SAFE_COLOR = /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i
const cleanColor = (c, fallback) => (c && SAFE_COLOR.test(String(c).trim()) ? String(c).trim() : fallback)
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

async function renderText(text, color, size, width) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${esc(text)}</span>`,
      font: `${FONT_FAMILY} ${size}`,
      width,
      wrap: 'word',
      rgba: true,
      align: 'left',
      spacing: Math.round(size * 0.04)
    }
  }).png().toBuffer({ resolveWithObject: true })
}

// maior tamanho de fonte em que o texto cabe no quadrado
async function fitText(text, color, box) {
  let lo = 14, hi = 170, best = null
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const r = await renderText(text, color, mid, box)
    if (r.info.height <= box && r.info.width <= box) { best = r; lo = mid + 1 } else { hi = mid - 1 }
  }
  return best || renderText(text, color, 14, box)
}

// quadro 512x512 no estilo "brat"
async function bratFrame(text, bg, color, blur) {
  const W = 512, pad = 26, box = W - pad * 2
  const bgc = cleanColor(bg, 'white')
  const fg = cleanColor(color, 'black')
  const t = await fitText(text.toLowerCase(), fg, box)

  let layer = t.data
  const sigma = parseFloat(blur)
  if (sigma > 0) layer = await sharp(layer).blur(Math.min(Math.max(sigma, 0.3), 20)).png().toBuffer()

  return sharp({ create: { width: W, height: W, channels: 4, background: bgc } })
    .composite([{ input: layer, left: pad, top: pad }])
}

async function gerarbrat(query, bg, text_color, blur) {
  try {
    if (!query) return { ok: false, msg: 'O texto (query) é obrigatório' }
    const file = tmpPath('webp')
    const frame = await bratFrame(query, bg, text_color, blur)
    await frame.webp({ quality: 92 }).toFile(file)
    keepTemporarily(file)
    return { ok: true, type: 'image', mime: 'image/webp', query, url: file }
  } catch (err) {
    return { ok: false, msg: `Não consegui gerar a imagem: ${err.message}` }
  }
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', ['-y', '-loglevel', 'error', ...args], { timeout: 120000 }, (err, _o, stderr) => {
      if (err) return reject(new Error(err.code === 'ENOENT' ? 'ffmpeg não encontrado' : (stderr || err.message)))
      resolve()
    })
  })
}

async function gerarbratvid(query, bg, text_color, bpm, blur) {
  const dir = path.join(TMP_DIR, `bratvid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  try {
    if (!query) return { ok: false, msg: 'O texto (query) é obrigatório' }

    const words = query.trim().split(/\s+/).slice(0, 30)
    fs.mkdirSync(dir, { recursive: true })

    for (let i = 0; i < words.length; i++) {
      const frame = await bratFrame(words.slice(0, i + 1).join(' '), bg, text_color, blur)
      await frame.png().toFile(path.join(dir, `f${String(i).padStart(3, '0')}.png`))
    }
    // segura o último quadro por mais um tempinho
    const last = path.join(dir, `f${String(words.length - 1).padStart(3, '0')}.png`)
    for (let k = 0; k < 3; k++) fs.copyFileSync(last, path.join(dir, `f${String(words.length + k).padStart(3, '0')}.png`))

    const fps = Math.min(Math.max((Number(bpm) || 140) / 60, 0.5), 6)
    const out = tmpPath('webp')
    const base = ['-framerate', String(fps), '-i', path.join(dir, 'f%03d.png'), '-loop', '0', '-an']

    try {
      await runFfmpeg([...base, '-c:v', 'libwebp_anim', '-q:v', '70', out])
    } catch {
      await runFfmpeg([...base, '-c:v', 'libwebp', '-lossless', '0', '-q:v', '70', out])
    }

    keepTemporarily(out)
    return { ok: true, type: 'video', mime: 'image/webp', query, url: out }
  } catch (err) {
    return { ok: false, msg: `Não consegui gerar o sticker animado: ${err.message}` }
  } finally {
    fs.rm(dir, { recursive: true, force: true }, () => {})
  }
}

async function fetchBuffer(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

async function gerarwelcomecard(avatar, nome, texto, fundo, corMoldura, corLinhas, glow) {
  try {
    if (!avatar || !nome) return { ok: false, msg: 'Avatar e Nome são obrigatórios para o Welcome Card' }

    const W = 900, H = 420, R = 105
    const ring = cleanColor(corMoldura, '#4da3ff')
    const lines = cleanColor(corLinhas, '#4da3ff')
    const cx = 190, cy = H / 2

    // fundo: imagem enviada ou degradê azul
    let base
    try {
      if (fundo && /^https?:\/\//i.test(fundo)) {
        base = await sharp(await fetchBuffer(fundo)).resize(W, H, { fit: 'cover' }).png().toBuffer()
      }
    } catch {}
    if (!base) {
      const grad = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#050b24"/><stop offset="1" stop-color="#0b2a6f"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`
      base = await sharp(Buffer.from(grad)).png().toBuffer()
    }

    // avatar redondo
    let avatarBuf
    try {
      const raw = await fetchBuffer(avatar)
      const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${R * 2}" height="${R * 2}"><circle cx="${R}" cy="${R}" r="${R}" fill="#fff"/></svg>`)
      avatarBuf = await sharp(raw).resize(R * 2, R * 2, { fit: 'cover' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()
    } catch {
      const ph = `<svg xmlns="http://www.w3.org/2000/svg" width="${R * 2}" height="${R * 2}"><circle cx="${R}" cy="${R}" r="${R}" fill="#1b3f9c"/></svg>`
      avatarBuf = await sharp(Buffer.from(ph)).png().toBuffer()
    }

    const shortName = nome.length > 22 ? nome.slice(0, 21) + '…' : nome
    const glowDef = glow === true || glow === 'true'
      ? `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter><circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="none" stroke="${ring}" stroke-width="10" filter="url(#b)"/>`
      : ''

    const under = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${glowDef.startsWith('<filter') ? glowDef.split('<circle')[0] : ''}</defs>
      <rect width="100%" height="100%" fill="#000" fill-opacity="0.35"/>
      ${glowDef.includes('<circle') ? '<circle' + glowDef.split('<circle')[1] : ''}
      <circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="${ring}"/>
      <rect x="360" y="${cy + 38}" width="470" height="4" rx="2" fill="${lines}"/>
      <rect x="360" y="${cy + 52}" width="300" height="4" rx="2" fill="${lines}" fill-opacity="0.6"/>
    </svg>`

    const over = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
      <text x="360" y="${cy - 20}" font-family="${FONT_FAMILY}" font-weight="bold" font-size="56" fill="#ffffff">${esc(shortName)}</text>
      <text x="360" y="${cy + 24}" font-family="${FONT_FAMILY}" font-size="30" fill="#cfe2ff">${esc(texto || '')}</text>
    </svg>`

    const file = tmpPath('png')
    await sharp(base)
      .composite([
        { input: Buffer.from(under), left: 0, top: 0 },
        { input: avatarBuf, left: cx - R, top: cy - R },
        { input: Buffer.from(over), left: 0, top: 0 }
      ])
      .png()
      .toFile(file)

    keepTemporarily(file)
    return { ok: true, type: 'image', mime: 'image/png', nome, url: file }
  } catch (err) {
    return { ok: false, msg: `Não consegui gerar o cartão: ${err.message}` }
  }
}

export {
  gerarbrat,
  gerarbratvid,
  gerarwelcomecard
}
