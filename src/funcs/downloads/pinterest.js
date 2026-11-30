// Pinterest sem API paga: lê a página pública do pin (download) e a busca pública do site (pesquisa).

const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'")

async function search(query) {
  try {
    if (!query) return { ok: false, msg: 'Termo de pesquisa inválido' }

    const data = encodeURIComponent(JSON.stringify({ options: { query, scope: 'pins', rs: 'typed' }, context: {} }))
    const source = encodeURIComponent(`/search/pins/?q=${query}&rs=typed`)
    const url = `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=${source}&data=${data}`

    const res = await fetch(url, {
      headers: {
        'User-Agent': UA,
        'Accept': 'application/json, text/javascript, */*, q=0.01',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Pinterest-AppState': 'active'
      },
      signal: AbortSignal.timeout(20000)
    })
    if (!res.ok) return { ok: false, msg: 'A pesquisa do Pinterest não respondeu agora. Tente de novo mais tarde.' }

    const json = await res.json()
    const results = json?.resource_response?.data?.results || []
    const urls = results
      .map(r => r?.images?.orig?.url || r?.images?.['736x']?.url)
      .filter(Boolean)

    if (!urls.length) return { ok: false, msg: 'Nenhuma imagem encontrada' }

    // embaralha para variar os resultados
    for (let i = urls.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [urls[i], urls[j]] = [urls[j], urls[i]]
    }

    return { ok: true, type: 'image', mime: 'image/jpeg', query, count: urls.length, urls: urls.slice(0, 10) }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

async function dl(url) {
  try {
    if (!url) return { ok: false, msg: 'URL inválida' }

    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(20000) })
    if (!res.ok) return { ok: false, msg: 'Não foi possível abrir esse link do Pinterest' }

    const html = await res.text()
    const m = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
    if (!m) return { ok: false, msg: 'Não foi possível obter o conteúdo' }

    const image = decode(m[1]).replace(/\/(?:136x136|236x|474x|564x)\//, '/736x/')
    return { ok: true, type: 'image', mime: 'image/jpeg', urls: [image] }
  } catch (err) {
    return { ok: false, msg: err.message }
  }
}

export { search, dl }
