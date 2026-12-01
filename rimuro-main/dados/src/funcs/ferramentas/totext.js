// Transcrição de áudio precisa de um modelo de IA (não roda local no Termux),
// então foi desativada.

async function totext() {
  return { ok: false, msg: 'Transcrição de áudio não está disponível nesta versão.' }
}

export { totext }
