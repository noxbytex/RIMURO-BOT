import { spawn } from 'child_process'

// Texto para voz sem API paga: usa o serviço de voz público do Google Tradutor (sem chave)
// e o ffmpeg para dar o "tom" de cada voz.

const MODELOS_VALIDOS = ['masculino', 'feminino', 'robo', 'alien']
const MAX_CHARS = 500
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'

const FILTROS = {
  feminino: null,
  masculino: 'asetrate=19200,aresample=24000,atempo=1.25',
  robo: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
  alien: 'asetrate=32400,aresample=24000,atempo=0.74,vibrato=f=6:d=0.5'
}

function dividirTexto(texto, max = 180) {
  const partes = []
  let atual = ''
  for (const palavra of texto.replace(/\s+/g, ' ').trim().split(' ')) {
    if ((atual + ' ' + palavra).trim().length > max) {
      if (atual) partes.push(atual)
      atual = palavra.slice(0, max)
    } else {
      atual = (atual + ' ' + palavra).trim()
    }
  }
  if (atual) partes.push(atual)
  return partes
}

async function vozGoogle(texto) {
  const buffers = []
  for (const parte of dividirTexto(texto)) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=pt-BR&q=${encodeURIComponent(parte)}`
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, 'Referer': 'https://translate.google.com/' },
      signal: AbortSignal.timeout(20000)
    })
    if (!res.ok) throw new Error(`Serviço de voz indisponível (HTTP ${res.status})`)
    buffers.push(Buffer.from(await res.arrayBuffer()))
  }
  return Buffer.concat(buffers)
}

function processarAudio(entrada, filtro) {
  return new Promise((resolve, reject) => {
    const args = ['-loglevel', 'error', '-i', 'pipe:0', ...(filtro ? ['-af', filtro] : []), '-b:a', '64k', '-f', 'mp3', 'pipe:1']
    const ff = spawn('ffmpeg', args)
    const out = []
    ff.stdout.on('data', c => out.push(c))
    ff.stdin.on('error', () => {})
    ff.on('error', err => reject(new Error(err.code === 'ENOENT' ? 'ffmpeg não encontrado. Instale o ffmpeg.' : err.message)))
    ff.on('close', code => {
      const buf = Buffer.concat(out)
      if (code === 0 && buf.length) resolve(buf)
      else reject(new Error('Falha ao processar o áudio'))
    })
    ff.stdin.end(entrada)
  })
}

async function tts(query, modelo = 'feminino') {
  try {
    if (!query || typeof query !== 'string') return { ok: false, msg: 'Texto inválido' }
    if (!MODELOS_VALIDOS.includes(modelo)) return { ok: false, msg: `Modelo inválido. Use: ${MODELOS_VALIDOS.join(', ')}` }
    if (query.length > MAX_CHARS) return { ok: false, msg: `Texto muito grande (máx. ${MAX_CHARS} caracteres).` }

    const bruto = await vozGoogle(query)
    const audio = await processarAudio(bruto, FILTROS[modelo])

    return { ok: true, audio, contentType: 'audio/mpeg', codigo: 200, modelo, message: 'sucesso' }
  } catch (err) {
    return { ok: false, msg: `❌ ${err.message}` }
  }
}

export { tts, MODELOS_VALIDOS }
