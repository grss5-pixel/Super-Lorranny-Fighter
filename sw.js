/* SUPER LORRANNY FIGHTER — service worker (jogo offline)
   Para publicar uma versão nova do jogo: mude o número em VERSAO. */
const VERSAO = 'v5';
const CACHE = 'slf-' + VERSAO;
 
const SCRIPTS = [
  'audio', 'camera', 'campanha', 'combate', 'config', 'cpu', 'debug', 'entrada', 'hud', 'lutador', 'main',
  'menu-principal', 'nucleo', 'opcoes', 'partida', 'pwa', 'render', 'selecao', 'sprites', 'touch',
].map((n) => './js/' + n + '.js');
 
const BASE = [
  './', './index.html', './manifest.webmanifest',
  ...SCRIPTS,
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];
 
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
 
self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(BASE);
    // um arquivo que falhe (ou não exista) não derruba a instalação
    await Promise.all([...ASSETS, ...SPRITES].map((u) => c.add(u).catch(() => {})));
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
 
  // páginas: tenta a rede primeiro (pega atualização), cai no cache se estiver offline
  if (req.mode === 'navigate') {
    ev.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
 
  // arquivos do jogo: cache primeiro (rápido e funciona offline); busca na rede só se faltar
  if (url.origin === location.origin) {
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
 