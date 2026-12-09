# Super Lorranny Fighter — versão app (PWA)

O game.js, o config.js e o touch.js NÃO mudam. O touch.js que você já tem cobre os controles de toque.
Estes arquivos só transformam o site em um app instalável.

## Estrutura da pasta do jogo

```
index.html
manifest.webmanifest   (novo)
sw.js                  (novo, fica na RAIZ, ao lado do index.html)
icons/                 (novo: icon-192.png, icon-512.png, icon-maskable-512.png)
js/config.js
js/game.js
js/touch.js
js/pwa.js              (novo)
assets/...
```

## 1) No index.html

Dentro do `<head>`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="theme-color" content="#12062e">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Lorranny">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
```

No fim do `<body>`, depois dos scripts que você já tem (a ordem importa):

```html
<script src="js/config.js"></script>
<script src="js/game.js"></script>
<script src="js/touch.js"></script>
<script src="js/pwa.js"></script>
```

## 2) Publicar (obrigatório)

App instalável só funciona em endereço HTTPS. Abrir o arquivo direto do celular ou pelo
computador via http://192.168... NÃO instala. Opções gratuitas: GitHub Pages, Netlify (arrastar a
pasta) ou Cloudflare Pages. Para testar no PC: `python3 -m http.server` e abrir http://localhost:8000.

## 3) Instalar no celular

- Android (Chrome): aparece o aviso "INSTALAR" no jogo, ou menu ⋮ > Instalar app.
- iPhone (Safari): botão Compartilhar > Adicionar à Tela de Início.

Instalado, o jogo abre em tela cheia, deitado, e funciona sem internet depois da primeira abertura.

## 4) Publicar atualização

Mude `VERSAO = 'v1'` para `'v2'` no sw.js. Quem abrir o app pega a versão nova.
Se adicionar sprite/arena/música nova, inclua o caminho na lista do sw.js.

## 5) Ícone

Os ícones em icons/ são provisórios (coroa dourada no roxo). Troque pelos seus, mantendo os
nomes e tamanhos. O "maskable" precisa de margem de ~20% em volta do desenho.

## Observações

- O touch.js liga sozinho no celular. O manifest abre com ?toque=1 para garantir.
- Música/efeitos: o navegador só libera o som após o primeiro toque; o game.js já trata isso.
- Se o P2 for humano no mesmo celular não dá: no toque só o P1 é controlado. Modo 1 jogador e campanha funcionam.
