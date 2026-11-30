import { execFile, spawn } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import { ytdlpExtraArgs } from '../utils/ytdlp.js'

// YouTube embutido no bot: usa yt-dlp + ffmpeg direto (sem API externa).
// Requisitos no servidor/Termux:  pip install -U yt-dlp   e   ffmpeg instalado.

const MAX_AUDIO_SECONDS = 30 * 60
const MAX_VIDEO_SECONDS = 10 * 60
const ytRegex = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

const ERR_YTDLP = 'yt-dlp não encontrado. Instale com: pip install -U yt-dlp'
const ERR_FFMPEG = 'ffmpeg não encontrado. Instale o ffmpeg no servidor.'

function ago(uploadDate) {
  if (!uploadDate || uploadDate.length !== 8) return 'Desconhecido'
  const d = new Date(`${uploadDate.slice(0, 4)}-${uploadDate.slice(4, 6)}-${uploadDate.slice(6, 8)}T00:00:00Z`)
  const days = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (days < 1) return 'hoje'
  if (days < 30) return `há ${days} dia${days > 1 ? 's' : ''}`
  const months = Math.floor(days / 30)
  if (months < 12) return `há ${months} ${months > 1 ? 'meses' : 'mês'}`
  const years = Math.max(1, Math.floor(days / 365))
  return `há ${years} ano${years > 1 ? 's' : ''}`
}

const safeName = (title, fallback) =>
  (title || fallback).replace(/[^\p{L}\p{N}\s]/gu, '').trim() || fallback

// Busca por nome ou link
function getInfo(input) {
  return new Promise((resolve, reject) => {
    const target = ytRegex.test(input) ? input : `ytsearch1:${input}`
    execFile(
      'yt-dlp',
      [...ytdlpExtraArgs(), '--dump-single-json', '--no-playlist', '--no-warnings', target],
      { maxBuffer: 20 * 1024 * 1024, timeout: 60000 },
      (err, stdout) => {
        if (err) {
          return reject(new Error(err.code === 'ENOENT' ? ERR_YTDLP : 'Não foi possível obter o vídeo'))
        }
        try {
          let j = JSON.parse(stdout)
          if (j.entries) j = j.entries[0]
          if (!j) return reject(new Error('Nenhum vídeo encontrado'))
          resolve({
            videoId: j.id,
            url: j.webpage_url,
            title: j.title,
            description: j.description || '',
            thumbnail: j.thumbnail,
            seconds: j.duration || 0,
            timestamp: j.duration_string || '',
            views: j.view_count || 0,
            ago: ago(j.upload_date),
            author: { name: j.uploader || j.channel || 'Desconhecido' }
          })
        } catch (e) {
          reject(e)
        }
      }
    )
  })
}

async function search(query) {
  try {
    const data = await getInfo(query)
    if (!data?.url) return { ok: false, msg: 'Nenhum vídeo encontrado' }
    return { ok: true, data }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

async function mp3(url, bitrate = 128, meta = null) {
  try {
    const info = meta?.url && meta?.seconds ? meta : await getInfo(url)
    if (info.seconds > MAX_AUDIO_SECONDS) return { ok: false, msg: 'Vídeo muito longo' }

    const buffer = await new Promise((resolve, reject) => {
      const yt = spawn('yt-dlp', [...ytdlpExtraArgs(), '-f', 'bestaudio', '--no-playlist', '-o', '-', info.url])
      const ff = spawn('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-vn', '-b:a', `${bitrate}k`, '-f', 'mp3', 'pipe:1'])
      const chunks = []

      const timer = setTimeout(() => {
        yt.kill('SIGKILL'); ff.kill('SIGKILL')
        reject(new Error('Tempo esgotado ao baixar o áudio'))
      }, 180000)

      yt.stdout.pipe(ff.stdin)
      ff.stdin.on('error', () => {})
      ff.stdout.on('data', c => chunks.push(c))

      yt.on('error', () => { clearTimeout(timer); ff.kill('SIGKILL'); reject(new Error(ERR_YTDLP)) })
      ff.on('error', () => { clearTimeout(timer); yt.kill('SIGKILL'); reject(new Error(ERR_FFMPEG)) })
      ff.on('close', code => {
        clearTimeout(timer)
        yt.kill('SIGKILL')
        if (code === 0 && chunks.length) resolve(Buffer.concat(chunks))
        else reject(new Error('Falha ao baixar/converter o áudio'))
      })
    })

    return {
      ok: true,
      buffer,
      title: info.title || 'YouTube Audio',
      thumbnail: info.thumbnail || '',
      filename: `${safeName(info.title, 'audio')}.mp3`
    }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

async function mp4(url, quality = 360, meta = null) {
  let tmp
  try {
    const info = meta?.url && meta?.seconds ? meta : await getInfo(url)
    if (info.seconds > MAX_VIDEO_SECONDS) return { ok: false, msg: 'Vídeo muito longo' }

    const h = [144, 240, 360, 480, 720].includes(Number(quality)) ? Number(quality) : 360
    tmp = path.join(os.tmpdir(), `nazuna-yt-${crypto.randomUUID()}.mp4`)

    await new Promise((resolve, reject) => {
      const yt = spawn('yt-dlp', [
        ...ytdlpExtraArgs(),
        '-f', `b[height<=${h}][ext=mp4]/b[height<=${h}]/b`,
        '--no-playlist', '--no-part', '-o', tmp, info.url
      ])
      const timer = setTimeout(() => {
        yt.kill('SIGKILL')
        reject(new Error('Tempo esgotado ao baixar o vídeo'))
      }, 300000)
      yt.on('error', () => { clearTimeout(timer); reject(new Error(ERR_YTDLP)) })
      yt.on('close', code => {
        clearTimeout(timer)
        if (code === 0 && fs.existsSync(tmp)) resolve()
        else reject(new Error('Falha ao baixar o vídeo'))
      })
    })

    const buffer = await fs.promises.readFile(tmp)
    return {
      ok: true,
      buffer,
      title: info.title || 'YouTube Video',
      thumbnail: info.thumbnail || '',
      filename: `${safeName(info.title, 'video')}.mp4`
    }
  } catch (err) {
    return { ok: false, msg: err.message }
  } finally {
    if (tmp) fs.promises.unlink(tmp).catch(() => {})
  }
}


// ==================== LISTA DE OPÇÕES (play com escolha) ====================

const PENDING_TTL = 60 * 1000
const pending = new Map()

function setPending(key, data) {
  pending.set(key, { ...data, expires: Date.now() + PENDING_TTL })
}
function getPending(key) {
  const p = pending.get(key)
  if (!p) return null
  if (p.expires < Date.now()) { pending.delete(key); return null }
  return p
}
function clearPending(key) { pending.delete(key) }
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of pending) if (v.expires < now) pending.delete(k)
}, 60000).unref()

function formatDuration(sec) {
  sec = Math.round(sec || 0)
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  const pad = n => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

function formatViews(n) {
  if (typeof n !== 'number' || !isFinite(n) || n <= 0) return ''
  const f = (v, suf) => `${(Math.round(v * 10) / 10).toString().replace('.', ',')} ${suf}`
  if (n >= 1e9) return f(n / 1e9, 'bi')
  if (n >= 1e6) return f(n / 1e6, 'mi')
  if (n >= 1e3) return f(n / 1e3, 'mil')
  return String(n)
}

const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t)

// Busca vários resultados de uma vez (rápido, sem baixar detalhes de cada um)
async function searchMany(query, limit = 5, maxSeconds = MAX_AUDIO_SECONDS) {
  try {
    const j = await new Promise((resolve, reject) => {
      execFile(
        'yt-dlp',
        [...ytdlpExtraArgs(), '--flat-playlist', '--dump-single-json', '--no-warnings', `ytsearch${limit + 4}:${query}`],
        { maxBuffer: 20 * 1024 * 1024, timeout: 60000 },
        (err, stdout) => {
          if (err) return reject(new Error(err.code === 'ENOENT' ? ERR_YTDLP : 'Não foi possível buscar agora'))
          try { resolve(JSON.parse(stdout)) } catch (e) { reject(e) }
        }
      )
    })

    const list = (j.entries || [])
      .filter(e => e && e.id && e.duration && e.duration <= maxSeconds)
      .slice(0, limit)
      .map(e => ({
        videoId: e.id,
        url: `https://www.youtube.com/watch?v=${e.id}`,
        title: e.title || 'Sem título',
        author: { name: e.uploader || e.channel || 'Desconhecido' },
        seconds: e.duration,
        timestamp: formatDuration(e.duration),
        views: typeof e.view_count === 'number' ? e.view_count : 0,
        thumbnail: `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg`
      }))

    if (!list.length) return { ok: false, msg: `😕 Não achei nada para *${cut(query, 60)}*. Tente outro nome.` }
    return { ok: true, data: list }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

function buildListText(query, results, { kind = 'audio', buttons = false } = {}) {
  const icon = kind === 'video' ? '🎬' : '🎧'
  const lines = [`${icon} *Resultados para:* ${cut(query, 60)}`, '']
  results.forEach((r, i) => {
    lines.push(`*${i + 1}.* ${cut(r.title, 70)}`)
    lines.push(`     👤 ${cut(r.author.name, 30)}  •  ⏱ ${r.timestamp}`)
    lines.push('')
  })
  lines.push(buttons ? '👇 Toque em *Escolher* para baixar' : `↩️ Responda com o *número* (1-${results.length}) para baixar`)
  lines.push('_⏳ Expira em 60 segundos_')
  return lines.join('\n')
}

function buildCard(meta, kind = 'audio') {
  const icon = kind === 'video' ? '🎬' : '🎵'
  const stats = [`⏱ ${meta.timestamp}`]
  const views = formatViews(meta.views)
  if (views) stats.push(`👀 ${views}`)
  if (meta.ago) stats.push(`📅 ${meta.ago}`)
  return `${icon} *${meta.title}*\n\n👤 ${meta.author.name}\n${stats.join('   •   ')}\n\n⏬ _Baixando seu ${kind === 'video' ? 'vídeo' : 'áudio'}..._`
}

export { search, mp3, mp4, searchMany, buildListText, buildCard, formatDuration, formatViews, setPending, getPending, clearPending }
export const ytmp3 = mp3
export const ytmp4 = mp4
