<p align="center">
  <img src="dados/midias/menu.jpg" width="320" alt="Rimuru Tempest Bot" />
</p>

<h1 align="center">Rimuru Tempest Bot</h1>

<p align="center">Bot de WhatsApp em Node.js — sempre com você 💙</p>

---

## Requisitos

- Node.js 20 ou mais novo
- `ffmpeg` e `yt-dlp` (usados nos downloads, no brat animado e no áudio do TTS)

### Termux (instale o Termux pelo F-Droid ou GitHub, não pela Play Store)

```bash
termux-setup-storage
pkg update -y && pkg upgrade -y
pkg install -y nodejs-lts ffmpeg python python-pip unzip tmux
pip install -U yt-dlp yt-dlp-ejs --break-system-packages

cd ~ && cp ~/storage/downloads/rimuro-main.zip . && unzip -o rimuro-main.zip && cd rimuro-main
npm install
npm install @img/sharp-wasm32 --force
npm run config
termux-wake-lock
npm start
```

Na primeira vez, escolha a opção **2** (código de pareamento).
O Node precisa ser 22 ou mais novo (`node -v`) e o yt-dlp precisa estar atualizado.

### Linux / VPS

```bash
sudo apt update && sudo apt install -y ffmpeg python3-pip nodejs npm
pip install -U yt-dlp --break-system-packages
npm install
npm run config
npm start
```

> Se um download parar de funcionar, atualize o yt-dlp: `pip install -U yt-dlp`.

---

## O que funciona sem nenhuma API paga

| Recurso | Comandos | Como funciona |
|---|---|---|
| Músicas e vídeos do YouTube | `play`, `ytmp3`, `playvid`, `ytmp4` | yt-dlp + ffmpeg. Mostra 5 resultados e a pessoa responde com o número (1-5) |
| TikTok (por link) | `tiktok` | yt-dlp |
| Instagram (por link) | `instagram`, `igstory` | yt-dlp (com leitura da página como reserva) |
| Letras | `letra` | LRCLIB (serviço público e gratuito) |
| Pinterest | `pinterest` | Leitura pública do site |
| Brat e brat animado | `brat`, `bratvid` | Gerados localmente (sharp + ffmpeg) |
| Cartão de boas-vindas | automático nos grupos | Gerado localmente (sharp) |
| Texto para voz | `tts` | Voz do Google Tradutor + efeitos do ffmpeg |
| Melhorar imagem | `upscale` | Ampliação local com nitidez (não é IA) |

### Botões (experimental)

Em `dados/src/config.json`, `"usar_botoes": true` faz a lista de resultados do `play` ir como lista interativa.
Se não aparecer direito no seu WhatsApp, volte para `false` (a lista numerada funciona em qualquer um).

### Desativados nesta versão

Pesquisa no TikTok, logotipos, edits, remover fundo e transcrição de áudio dependiam de serviços externos pagos.

---

## Menu em azul

O padrão do design dos menus já vem azul. Se você já usava o bot e o menu continuou com o visual antigo,
use `#resetdesign` (como dono) para aplicar o padrão azul.

---

## Créditos e licença

Este projeto é derivado do **Nazuna**, criado por **Hiudy** e mantido por **DevTokyo**.
A licença original (ISC) e os créditos de autoria foram mantidos no `package.json`.
