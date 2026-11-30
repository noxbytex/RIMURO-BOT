import { execFile, execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'

// Utilitários locais (sem API externa): baixa mídia com yt-dlp para uma pasta temporária.
// Requisito: pip install -U yt-dlp  (e ffmpeg)

export const TMP_DIR = path.join(os.tmpdir(), 'rimuru-media')
fs.mkdirSync(TMP_DIR, { recursive: true })

const ERR_YTDLP = 'yt-dlp não encontrado. Instale com: pip install -U yt-dlp'

// O YouTube exige um motor de JavaScript externo. Ativa o node se o yt-dlp instalado souber usar.
let extraArgs = null
export function ytdlpExtraArgs() {
  if (extraArgs) return extraArgs
  extraArgs = []
  try {
    const help = execFileSync('yt-dlp', ['--help'], { encoding: 'utf8', timeout: 15000, maxBuffer: 10 * 1024 * 1024 })
    if (help.includes('--js-runtimes')) extraArgs = ['--js-runtimes', 'node']
  } catch {}
  return extraArgs
}

// limpa sobras de execuções anteriores (mais de 1h)
try {
  for (const f of fs.readdirSync(TMP_DIR)) {
    const p = path.join(TMP_DIR, f)
    if (Date.now() - fs.statSync(p).mtimeMs > 3600000) fs.unlinkSync(p)
  }
} catch {}

export function tmpPath(ext = 'bin') {
  return path.join(TMP_DIR, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`)
}

// apaga o arquivo depois de um tempo (o Baileys lê o arquivo na hora do envio)
export function keepTemporarily(file, ms = 10 * 60 * 1000) {
  setTimeout(() => fs.unlink(file, () => {}), ms).unref()
  return file
}

export function typeFromFile(file) {
  return /\.(jpe?g|png|webp|gif)$/i.test(file) ? 'image' : 'video'
}

export function mimeFromFile(file) {
  const ext = path.extname(file).slice(1).toLowerCase()
  if (['jpg', 'jpeg'].includes(ext)) return 'image/jpeg'
  if (['png', 'webp', 'gif'].includes(ext)) return `image/${ext}`
  return 'video/mp4'
}

function friendlyError(err, stderr = '') {
  if (err?.code === 'ENOENT') return ERR_YTDLP
  const t = `${stderr}`.toLowerCase()
  if (t.includes('unsupported url')) return 'Link não suportado.'
  if (t.includes('login') || t.includes('cookies') || t.includes('private')) return 'Esse conteúdo exige login ou é privado.'
  if (t.includes('file is larger than max-filesize')) return 'O arquivo é grande demais para enviar.'
  if (t.includes('404') || t.includes('not available') || t.includes('unavailable')) return 'Conteúdo indisponível ou removido.'
  if (err?.killed) return 'Tempo esgotado ao baixar.'
  return 'Não foi possível baixar esse link agora.'
}

export function ytdlpDownload(url, { maxMB = 80, playlist = false, timeout = 180000 } = {}) {
  return new Promise((resolve, reject) => {
    const id = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`
    const base = path.join(TMP_DIR, id)
    const args = [
      ...ytdlpExtraArgs(),
      playlist ? '--yes-playlist' : '--no-playlist',
      '-f', 'b[ext=mp4]/bv*[ext=mp4]+ba[ext=m4a]/b',
      '--max-filesize', `${maxMB}M`,
      '--no-warnings', '--no-part', '--write-info-json',
      '-o', `${base}-%(autonumber)02d.%(ext)s`,
      url
    ]

    execFile('yt-dlp', args, { timeout, maxBuffer: 20 * 1024 * 1024 }, (err, _out, stderr) => {
      const all = fs.readdirSync(TMP_DIR).filter(f => f.startsWith(id)).sort()
      const infos = []
      const files = []
      for (const f of all) {
        const p = path.join(TMP_DIR, f)
        if (f.endsWith('.info.json')) {
          try { infos.push(JSON.parse(fs.readFileSync(p, 'utf8'))) } catch {}
          fs.unlink(p, () => {})
        } else if (!f.endsWith('.part')) {
          files.push(p)
        }
      }
      if (err && !files.length) return reject(new Error(friendlyError(err, stderr)))
      resolve({ files, infos })
    })
  })
}
