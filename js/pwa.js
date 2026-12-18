/* SUPER LORRANNY FIGHTER — registro do app instalável (PWA)
   Carregue DEPOIS do touch.js. Não mexe no game.js. */
(() => {
  'use strict';
 
  // 1) service worker (jogo funciona offline depois da primeira visita)
  //    e procura versão nova sozinho, sem o jogador precisar limpar nada
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // só recarrega se já existia um worker antes: na primeira visita não há nada para atualizar
    const tinhaWorker = !!navigator.serviceWorker.controller;
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!tinhaWorker || recarregou) return;
      // não recarrega no meio de uma luta: espera o jogador voltar ao menu principal
      const tentar = () => {
        if (typeof telaMenuPrincipal !== 'undefined' && !telaMenuPrincipal) return false;
        recarregou = true;
        location.reload(); // roda a versão nova do jogo
        return true;
      };
      if (!tentar()) {
        const i = setInterval(() => { if (tentar()) clearInterval(i); }, 2000);
      }
    });
 
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update();                                                            // ao abrir
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update(); }); // ao voltar pro app
        setInterval(() => reg.update(), 30 * 60 * 1000);                          // a cada 30 min com o app aberto
      }).catch(() => { /* sem SW: o jogo roda normal, só não fica offline */ });
    });
  }
 
  // 2) o jogo roda instalado (tela cheia sem barra do navegador)?
  const instalado = () =>
    (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) ||
    navigator.standalone === true;
 
  // 3) travas de comportamento do navegador que atrapalham um jogo
  document.addEventListener('gesturestart', (e) => e.preventDefault());          // zoom por pinça (iOS)
  document.addEventListener('dblclick', (e) => e.preventDefault());              // zoom por toque duplo
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
 
  // 4) mantém a tela ligada durante o jogo
  let trava = null;
  async function pedirTela() {
    try { if ('wakeLock' in navigator) trava = await navigator.wakeLock.request('screen'); } catch (_) { /* tudo bem */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pedirTela(); });
  window.addEventListener('pointerdown', pedirTela, { once: true });
 
  // 5) botão/aviso "INSTALAR"
  let evInstalar = null;
  const estilo = document.createElement('style');
  estilo.textContent = `
  .pwa-aviso{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);z-index:100;
    display:none;align-items:center;gap:10px;max-width:92vw;padding:10px 14px;border-radius:12px;border:3px solid #ffd24a;
    background:rgba(18,6,46,.95);color:#f5e6ff;font:11px/1.5 'Press Start 2P',monospace;text-align:center}
  .pwa-aviso button{font:inherit;color:#2a0a4a;background:#ffd24a;border:0;border-radius:8px;padding:8px 10px;cursor:pointer}
  .pwa-aviso .x{background:transparent;color:#ffd24a;padding:4px 8px}`;
  document.head.appendChild(estilo);
 
  const aviso = document.createElement('div');
  aviso.className = 'pwa-aviso';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(aviso));
  if (document.body) document.body.appendChild(aviso);
 
  const mostrar = (html, botao, aoClicar) => {
    if (instalado() || sessionStorage.getItem('pwa-fechou')) return;
    aviso.innerHTML = `<span>${html}</span>` + (botao ? `<button type="button" class="ok">${botao}</button>` : '') + '<button type="button" class="x" aria-label="Fechar">X</button>';
    aviso.style.display = 'flex';
    const ok = aviso.querySelector('.ok');
    if (ok) ok.onclick = () => { aoClicar(); aviso.style.display = 'none'; };
    aviso.querySelector('.x').onclick = () => { aviso.style.display = 'none'; try { sessionStorage.setItem('pwa-fechou', '1'); } catch (_) { /* tudo bem */ } };
    setTimeout(() => { aviso.style.display = 'none'; }, 9000);
  };
 
  // Android/Chrome: o navegador avisa que dá para instalar
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    evInstalar = e;
    mostrar('INSTALE O JOGO NO CELULAR', 'INSTALAR', async () => { evInstalar.prompt(); await evInstalar.userChoice; evInstalar = null; });
  });
  window.addEventListener('appinstalled', () => { aviso.style.display = 'none'; });
 
  // iPhone/iPad (Safari não tem botão de instalar): mostra a dica
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !instalado()) {
    window.addEventListener('load', () => setTimeout(() => mostrar('NO SAFARI: TOQUE EM COMPARTILHAR E "ADICIONAR À TELA DE INÍCIO"'), 1500));
  }
 
  // 6) pede paisagem quando possível (o jogo é 4:3 e fica melhor deitado)
  if (instalado() && screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
})();
 