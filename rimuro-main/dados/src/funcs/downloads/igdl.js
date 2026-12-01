import { ytdlpDownload, keepTemporarily, typeFromFile, mimeFromFile } from '../utils/ytdlp.js'

// Instagram local: tenta yt-dlp; se não der, lê as tags og:image/og:video da página.

const UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")

async function scrapeOg(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(20000) })
  if (!res.ok) return []
  const html = await res.text()
  const get = (prop) => {
    const m = html.match(new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'))
      || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${prop}["']`, 'i'))
    return m ? decode(m[1]) : null
  }
  const video = get('og:video') || get('og:video:secure_url')
  if (video) return [{ type: 'video', url: video, mime: 'video/mp4' }]
  const image = get('og:image')
  if (image) return [{ type: 'image', url: image, mime: 'image/jpeg' }]
  return []
}

async function dl(url) {
  try {
    if (!url) return { ok: false, msg: 'URL inválida' }

    let data = []
    let lastError = null

    try {
      const { files } = await ytdlpDownload(url, { maxMB: 80, playlist: true })
      data = files.map(f => ({ type: typeFromFile(f), url: keepTemporarily(f), mime: mimeFromFile(f) }))
    } catch (e) {
      lastError = e
    }

    if (!data.length) {
      try { data = await scrapeOg(url) } catch {}
    }

    if (!data.length) {
      return { ok: false, msg: lastError?.message || 'Postagem não encontrada' }
    }

    return { ok: true, data, count: data.length }
  } catch (err) {
    return { ok: false, msg: 'Erro ao baixar post: ' + err.message }
  }
}

export { dl }
