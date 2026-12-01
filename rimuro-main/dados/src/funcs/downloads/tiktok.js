import { ytdlpDownload, keepTemporarily, typeFromFile, mimeFromFile } from '../utils/ytdlp.js'

// TikTok 100% local (yt-dlp), sem API externa.

async function search(query) {
  return {
    ok: false,
    msg: '🔎 A pesquisa no TikTok não está disponível nesta versão.\nEnvie o *link* do vídeo para baixar.'
  }
}

async function dl(url) {
  try {
    if (!url) return { ok: false, msg: 'URL inválida' }

    const { files, infos } = await ytdlpDownload(url, { maxMB: 80 })
    if (!files.length) return { ok: false, msg: 'Não foi possível obter o vídeo' }

    files.forEach(f => keepTemporarily(f))
    const info = infos[0] || {}

    return {
      ok: true,
      title: info.description || info.title || '',
      type: typeFromFile(files[0]),
      mime: mimeFromFile(files[0]),
      urls: files, // caminhos locais (o Baileys aceita { url: caminho })
      author: info.uploader || info.creator || info.channel,
      username: info.uploader_id || info.channel,
      views: info.view_count,
      likes: info.like_count,
      comments: info.comment_count,
      shares: info.repost_count
    }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

export { search, dl }
