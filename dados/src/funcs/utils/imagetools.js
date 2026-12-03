import sharp from './sharpLoader.js'
import { tmpPath, keepTemporarily } from './ytdlp.js'

// Ferramentas de imagem locais (sharp), sem API externa.

async function removeBg() {
  return { ok: false, msg: '✂️ Remover fundo não está disponível nesta versão.' }
}

// Aumenta a resolução com reamostragem de alta qualidade (Lanczos + nitidez).
// Não é "IA": amplia e deixa mais nítida, mas não inventa detalhes novos.
async function upscale(input, scale = 2) {
  try {
    const raw = Buffer.isBuffer(input)
      ? input
      : Buffer.from(await (await fetch(String(input), { signal: AbortSignal.timeout(20000) })).arrayBuffer())

    const buf = await sharp(raw).rotate().toBuffer()
    const meta = await sharp(buf).metadata()

    const s = Math.min(Math.max(Number(scale) || 2, 1), 4)
    let w = Math.round(meta.width * s)
    let h = Math.round(meta.height * s)
    const MAX = 4096
    if (Math.max(w, h) > MAX) {
      const f = MAX / Math.max(w, h)
      w = Math.round(w * f)
      h = Math.round(h * f)
    }

    const out = tmpPath('jpg')
    await sharp(buf).resize(w, h, { kernel: 'lanczos3' }).sharpen({ sigma: 1.1 }).jpeg({ quality: 92 }).toFile(out)
    keepTemporarily(out)

    return { ok: true, result: { download: out } }
  } catch (err) {
    return { ok: false, msg: `Não consegui melhorar a imagem: ${err.message}` }
  }
}

export default {
  removeBg,
  upscale
}

export {
  removeBg,
  upscale
}
