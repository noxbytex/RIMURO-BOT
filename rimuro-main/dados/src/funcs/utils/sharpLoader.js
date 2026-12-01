// Carrega o sharp sem derrubar o bot quando ele não existe para o aparelho
// (acontece no Termux/Android). Sem o sharp, só os recursos de imagem ficam indisponíveis.

let sharpModule = null

try {
  sharpModule = (await import('sharp')).default
} catch (e) {
  console.warn('[sharp] Não foi possível carregar o sharp neste aparelho.')
  console.warn('[sharp] O bot funciona normalmente, mas brat, cartão de boas-vindas, upscale e algumas figurinhas ficam indisponíveis.')
  console.warn('[sharp] Motivo:', String(e?.message || e).split('\n')[0])
}

export const sharpDisponivel = !!sharpModule

export default function sharp(...args) {
  if (!sharpModule) {
    throw new Error('O módulo sharp não está disponível neste aparelho (veja o tutorial de instalação).')
  }
  return sharpModule(...args)
}
