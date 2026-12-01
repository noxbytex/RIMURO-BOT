// Os efeitos de "edits" dependiam de um serviço externo pago e foram desativados.

async function geraredit() {
  return { ok: false, msg: '🎞️ Esse efeito não está disponível nesta versão.' }
}

export { geraredit }
