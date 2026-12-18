/* SUPER LORRANNY FIGHTER — service worker (jogo offline)
   Para publicar uma versão nova do jogo: mude o número em VERSAO. */
const VERSAO = 'v9';
const CACHE = 'slf-' + VERSAO;
 
const SCRIPTS = [
  'audio', 'camera', 'campanha', 'combate', 'config', 'cpu', 'debug', 'entrada', 'hud', 'lutador', 'main',
  'menu-principal', 'nucleo', 'opcoes', 'partida', 'pwa', 'render', 'selecao', 'sprites', 'touch',
].map((n) => './js/' + n + '.js');
 
// só a página é obrigatória: sem ela a instalação falha
const ESSENCIAIS = ['./', './index.html'];
// o resto (código, css, manifest): se algum faltar no servidor, não derruba a atualização
const BASE = ['./manifest.webmanifest', './css/style.css', ...SCRIPTS];
 
// ícones: se algum faltar, não derruba a instalação
const ICONES = ['./icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
 
const ASSETS = [
  'arena/arena-fundo', 'arena/arena-neon', 'arena/arena-sakura',
  'ui/logo', 'ui/menu-fundo', 'ui/cena-terra', 'ui/cena-vitor-terra', 'ui/cena-lorranny',
  'ui/retrato-lorranny', 'ui/retrato-vitor', 'ui/retrato-gregory', 'ui/retrato-manu',
].map((n) => './assets/' + n + '.png');
 
const PERSONAGENS = ['lorranny', 'vitor', 'gregory', 'manu'];
const GOLPES = [
  'parado', 'andando', 'agachar', 'agachado', 'pulo', 'dano', 'defesa', 'derrota',
  'soco', 'chute', 'soco-agachado', 'chute-agachado', 'soco-aereo', 'chute-aereo',
];
// só entram no cache os arquivos que existirem (cada personagem usa um subconjunto)
const SPRITES = PERSONAGENS.flatMap((p) => GOLPES.map((g) => `./assets/sprites/${p}-${g}.png`));
 
// 'reload' ignora o cache HTTP do navegador/servidor: o cache novo nunca guarda cópia velha
const fresco = (u) => new Request(u, { cache: 'reload' });
 
self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ESSENCIAIS.map(fresco));
    // um arquivo que falhe (ou não exista) não derruba a instalação
    await Promise.all([...BASE, ...ICONES, ...ASSETS, ...SPRITES].map((u) => c.add(fresco(u)).catch(() => {})));
    await self.skipWaiting();
  })());
});
 
self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('slf-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
 
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
 
  // páginas: rede primeiro (pega atualização), cai no cache se estiver offline
  if (req.mode === 'navigate') {
    ev.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
 
  if (url.origin === location.origin) {
    // código (js, css, manifest): rede primeiro, cache só como reserva offline.
    // São arquivos pequenos, e assim o celular nunca fica preso numa versão velha.
    if (/\.(js|css|webmanifest)$/.test(url.pathname)) {
      ev.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => {
        if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
        return r;
      }).catch(() => caches.match(req, { ignoreSearch: true })));
      return;
    }
 
    // imagens e sprites: cache primeiro (rápido e funciona offline); busca na rede só se faltar
    ev.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); }
      return r;
    })));
    return;
  }
 
  // fontes e outros domínios (ex.: Google Fonts): usa o cache e atualiza em segundo plano
  ev.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req);
    const rede = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || rede;
  }));
});
 