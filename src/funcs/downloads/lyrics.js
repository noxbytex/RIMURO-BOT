// Letras via LRCLIB (serviço público e gratuito, sem chave): https://lrclib.net

async function getLyrics(topic) {
  try {
    const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(topic)}`, {
      headers: { 'User-Agent': 'RimuruTempestBot/1.0' },
      signal: AbortSignal.timeout(20000)
    })
    if (!res.ok) return `⚠️ Não consegui buscar a letra agora (HTTP ${res.status}). Tente de novo daqui a pouco.`

    const list = await res.json()
    const music = Array.isArray(list) ? list.find(m => m?.plainLyrics) : null

    if (!music) return `😕 Não achei a letra de *${topic}*.\nTente no formato: artista - música`

    const title = music.trackName || 'Título não disponível'
    const artist = music.artistName || 'Artista desconhecido'
    const album = music.albumName ? `\n💿 Álbum: ${music.albumName}` : ''

    const text = `🎵 *${title}*\n👤 Artista: ${artist}${album}\n\n📜 *Letra:*\n\n${music.plainLyrics.trim()}`

    return { text }
  } catch (err) {
    return `⚠️ Não consegui buscar a letra agora: ${err.message}`
  }
}

export default getLyrics
