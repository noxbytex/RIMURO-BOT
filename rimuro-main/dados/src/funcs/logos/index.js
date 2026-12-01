// Os logotipos dependiam de um serviço externo pago e foram desativados.

const msg = '🎨 Os logotipos não estão disponíveis nesta versão.'

async function gerarLogo() {
  return { ok: false, msg }
}

async function gerarLogo2() {
  return { ok: false, msg }
}

export { gerarLogo, gerarLogo2 }
