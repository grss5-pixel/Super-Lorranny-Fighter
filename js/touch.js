/* ==========================================================================
   SUPER LORRANNY FIGHTER — controles de toque (celular / tablet)
   Depende de js/game.js (usa window.__jogo). Não precisa mexer no game.js.
 
   - Liga sozinho em telas de toque (ou force com ?toque=1 na URL; desligue com ?toque=0).
   - Na luta: direcional (← → ↑ pular · ↓ agachar, diagonais valem) + SOCO / CHUTE / ESP. (A defesa é segurar o direcional para trás.)
   - Nos menus, seleção, cutscenes: direcional + OK + VOLTAR.
   - Controla o P1. (O P2 continua no teclado ou é o computador.)
   ========================================================================== */
(() => {
  'use strict';
 
  const params = new URLSearchParams(location.search);
  const forcar = params.get('toque');
  if (forcar === '0') return;
 
  const ACOES = ['esq', 'dir', 'cima', 'baixo', 'soco', 'chute', 'especial'];
  const mantido = Object.fromEntries(ACOES.map((a) => [a, false])); // o que os dedos estão segurando
  const escrito = Object.assign({}, mantido);                        // o que já foi passado ao jogo
  let ativo = false;
  let tela = 'carregando';
  let J = null;
  let raiz = null;
  let repeticao = null;
 
  /* ---------------------------------------------------------------- estado do jogo */
  function telaAtual() {
    J = window.__jogo;
    if (!J) return 'carregando';
    if (J.menuAberto) return 'pausa';
    if (J.capturando) return 'captura';
    if (J.telaMenuPrincipal) return 'principal';
    if (J.telaCutscene) return 'cutscene';
    if (J.telaInter) return 'inter';
    if (J.telaArena) return 'arena';
    if (J.telaSelecao) return 'selecao';
    return 'luta';
  }
 
  function vibrar() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) { /* tudo bem */ } }
 
  /* ---------------------------------------------------------------- teclas sintéticas (menus) */
  function enviarTecla(code, key) {
    const init = { code, key: key || code, bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent('keydown', init));
    window.dispatchEvent(new KeyboardEvent('keyup', init));
  }
 
  // na seleção, as setas só movem o P1 se baterem com o mapa dele; por isso usamos o mapa do P1
  function codigoNav(acao) {
    if (J && (tela === 'selecao' || tela === 'arena')) {
      const m = J.modo === 'cpu' ? J.CONFIG.controlesSolo.p1 : J.CONFIG.controles.p1;
      if (m && m[acao] && m[acao].code) return m[acao].code;
    }
    return { esq: 'ArrowLeft', dir: 'ArrowRight', cima: 'ArrowUp', baixo: 'ArrowDown' }[acao];
  }
 
  function teclaVoltar() {
    if (tela === 'cutscene' || tela === 'inter' || tela === 'captura') return 'Escape';
    return 'Backspace';
  }
 
  function pararRepeticao() {
    if (repeticao) { clearTimeout(repeticao.t1); clearInterval(repeticao.t2); repeticao = null; }
  }
 
  function navegar(acao) {
    enviarTecla(codigoNav(acao));
    pararRepeticao();
    const r = { acao, t1: 0, t2: 0 };
    r.t1 = setTimeout(() => { r.t2 = setInterval(() => enviarTecla(codigoNav(acao)), 150); }, 360);
    repeticao = r;
  }
 
  /* ---------------------------------------------------------------- direção / ação */
  function pressionar(acao) {
    mantido[acao] = true;
    if (tela === 'luta') {
      if (acao === 'cima' || acao === 'soco' || acao === 'chute') J.pendentes.p1[acao] = true; // "apertou agora"
      J.teclas.p1[acao] = true;
      escrito[acao] = true; // garante que um toque muito rápido também seja solto depois
    } else if (['esq', 'dir', 'cima', 'baixo'].includes(acao)) {
      navegar(acao);
    }
  }
 
  function soltar(acao) {
    mantido[acao] = false;
    if (repeticao && repeticao.acao === acao) pararRepeticao();
  }
 
  // chamado a cada quadro: mantém no jogo o que está sendo segurado (sobrevive a pausa e a trocas de tela)
  function sincronizar() {
    if (tela !== 'luta' || !J) return;
    const t = J.teclas.p1;
    for (const a of ACOES) {
      if (mantido[a] || escrito[a]) t[a] = mantido[a];
      escrito[a] = mantido[a];
    }
  }
 
  function soltarTudoToque() {
    for (const a of ACOES) mantido[a] = false;
    pararRepeticao();
    if (raiz) raiz.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
  }
 
  /* ---------------------------------------------------------------- interface */
  const CSS = `
body.modo-toque{margin:0!important;overflow:hidden!important;position:fixed;inset:0;width:100%;height:100%;
  overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation}
body.modo-toque .cena{display:flex!important;flex-direction:column!important;align-items:center!important;
  justify-content:center!important;width:100vw!important;height:100vh!important;height:100dvh!important;
  min-height:0!important;max-width:none!important;padding:0!important;margin:0!important;gap:0!important;box-sizing:border-box}
body.modo-toque .painel,body.modo-toque .dicas{display:none!important}
body.modo-toque .palco{flex:none!important;position:relative;margin:0!important;max-width:none!important;
  width:min(100vw,calc(100vh*1094/820))!important;width:min(100vw,calc(100dvh*1094/820))!important}
body.modo-toque .palco canvas{width:100%!important;height:auto!important;max-height:none!important;display:block}
@media (orientation:portrait){
  body.modo-toque .cena{justify-content:flex-start!important;padding-top:env(safe-area-inset-top,0px)!important}
}
 
.tc{position:fixed;z-index:50;display:none;touch-action:none;font-family:'Press Start 2P',monospace;
  --u:clamp(56px,15.5vmin,92px);--d:clamp(128px,34vmin,188px);-webkit-user-select:none;user-select:none}
@media (orientation:portrait){.tc{--u:clamp(64px,19vmin,98px);--d:clamp(150px,42vmin,214px)}}
 
/* quais grupos aparecem em cada tela */
body[data-tela="luta"] .tc-esq,body[data-tela="principal"] .tc-esq,body[data-tela="selecao"] .tc-esq,
body[data-tela="arena"] .tc-esq,body[data-tela="inter"] .tc-esq{display:block}
body[data-tela="luta"] .tc-luta{display:block}
body[data-tela="principal"] .tc-menu,body[data-tela="selecao"] .tc-menu,body[data-tela="arena"] .tc-menu,
body[data-tela="cutscene"] .tc-menu,body[data-tela="inter"] .tc-menu,body[data-tela="captura"] .tc-menu{display:block}
body[data-tela="luta"] .tc-topo,body[data-tela="principal"] .tc-topo,body[data-tela="selecao"] .tc-topo,
body[data-tela="arena"] .tc-topo,body[data-tela="inter"] .tc-topo,body[data-tela="cutscene"] .tc-topo{display:flex}
body:not([data-tela="luta"]) .tc-pausa{display:none}
 
/* direcional: 4 teclas em cruz */
.tc-esq{left:calc(env(safe-area-inset-left,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 14px);
  width:var(--d);height:var(--d);border:0;background:none}
.tc-seta{position:absolute;width:34%;height:34%;display:flex;align-items:center;justify-content:center;
  color:#ffd24a;pointer-events:none;box-sizing:border-box;
  border-radius:10px;border:2px solid #7a2bd0;border-bottom-width:6px;
  background:linear-gradient(#3b1380,#220a52);box-shadow:0 2px 0 rgba(0,0,0,.45)}
.tc-seta::before{content:'';width:42%;height:42%;background:currentColor;clip-path:polygon(50% 0,100% 100%,0 100%)}
.tc-seta.on{color:#2a0a4a;background:#ffd24a;border-color:#ffd24a;border-bottom-width:2px;transform:translateY(4px)}
.tc-seta[data-d="cima"]{left:33%;top:0}
.tc-seta[data-d="baixo"]{left:33%;bottom:0}
.tc-seta[data-d="esq"]{left:0;top:33%}
.tc-seta[data-d="dir"]{right:0;top:33%}
.tc-seta[data-d="cima-esq"]{left:0;top:0}
.tc-seta[data-d="cima-dir"]{right:0;top:0}
.tc-seta[data-d="baixo"]::before{transform:rotate(180deg)}
.tc-seta[data-d="cima-esq"]::before{transform:rotate(-45deg)}
.tc-seta[data-d="cima-dir"]::before{transform:rotate(45deg)}
.tc-seta[data-d="esq"]::before{transform:rotate(-90deg)}
.tc-seta[data-d="dir"]::before{transform:rotate(90deg)}
 
/* botões: teclas */
.tc-btn{position:absolute;width:var(--u);height:var(--u);box-sizing:border-box;
  border-radius:14px;border:2px solid #7a2bd0;border-bottom-width:6px;
  background:linear-gradient(#3b1380,#220a52);color:#ffd24a;
  font-size:calc(var(--u)*.15);line-height:1.2;text-align:center;
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 2px 0 rgba(0,0,0,.45);padding:0;
  font-family:inherit;touch-action:none;-webkit-appearance:none;appearance:none;cursor:pointer}
.tc-btn.on{background:#ffd24a;color:#2a0a4a;border-color:#ffd24a;border-bottom-width:2px;transform:translateY(4px)}
.tc-luta,.tc-menu{right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 14px);
  width:calc(var(--u)*2.4);height:calc(var(--u)*2.5)}
.tc-luta .tc-soco{left:0;bottom:0}
.tc-luta .tc-chute{right:0;bottom:calc(var(--u)*.45)}
.tc-luta .tc-esp{right:calc(var(--u)*.15);top:0;width:calc(var(--u)*.72);height:calc(var(--u)*.72);
  font-size:calc(var(--u)*.11);opacity:.7}
.tc-menu{height:calc(var(--u)*1.9)}
.tc-menu .tc-ok{right:0;bottom:calc(var(--u)*.45);width:calc(var(--u)*1.15);height:calc(var(--u)*1.15);font-size:calc(var(--u)*.2)}
.tc-menu .tc-voltar{left:0;bottom:0}
 
/* pausa e tela cheia */
.tc-topo{top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 10px);gap:8px;
  display:none}
.tc-mini{position:static;width:46px;height:46px;box-sizing:border-box;border-radius:10px;
  border:2px solid #7a2bd0;border-bottom-width:6px;background:linear-gradient(#3b1380,#220a52);
  color:#ffd24a;display:flex;align-items:center;justify-content:center;padding:0;touch-action:none}
.tc-mini svg{width:22px;height:22px;fill:currentColor}
.tc-mini.on{background:#ffd24a;color:#2a0a4a;border-color:#ffd24a;border-bottom-width:2px}
@media (orientation:portrait){
  .tc-topo{top:calc(env(safe-area-inset-top,0px) + 74.95vw + 8px)}
}
`;
 
  const SVG_PAUSA = '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>';
  const SVG_TELA = '<svg viewBox="0 0 24 24"><path d="M3 3h7v3H6v4H3V3zm11 0h7v7h-3V6h-4V3zM3 14h3v4h4v3H3v-7zm15 0h3v7h-7v-3h4v-4z"/></svg>';
 
  function ligarBotao(el, descer, subir) {
    let preso = false;
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (preso) return;
      preso = true;
      try { el.setPointerCapture(ev.pointerId); } catch (_) { /* tudo bem */ }
      el.classList.add('on');
      vibrar();
      descer();
    });
    const fim = () => {
      if (!preso) return;
      preso = false;
      el.classList.remove('on');
      if (subir) subir();
    };
    el.addEventListener('pointerup', fim);
    el.addEventListener('pointercancel', fim);
    el.addEventListener('lostpointercapture', fim);
  }
 
  function ligarDirecional(el) {
    let id = null;
    const setas = {};
    el.querySelectorAll('.tc-seta').forEach((s) => { setas[s.dataset.d] = s; });
 
    function aplicar(novo) {
      for (const d of ['esq', 'dir', 'cima', 'baixo']) {
        if (novo[d] === mantido[d]) continue;
        if (novo[d]) pressionar(d); else soltar(d);
        setas[d].classList.toggle('on', novo[d]);
      }
      // diagonais: acendem quando o dedo está no canto (cima + lado ao mesmo tempo)
      setas['cima-esq'].classList.toggle('on', !!(novo.cima && novo.esq));
      setas['cima-dir'].classList.toggle('on', !!(novo.cima && novo.dir));
    }
 
    function ler(ev) {
      const r = el.getBoundingClientRect();
      const dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const z = 0.26, ax = Math.abs(dx), ay = Math.abs(dy);
      // botões ↖ ↗: o quadrado inteiro do canto vale como pulo para o lado
      // (cada tecla ocupa 34% do direcional, então o canto começa em 1 - 2 * 0.34 = 0.32)
      if (dy < -0.32 && ax > 0.32) {
        aplicar({ esq: dx < 0, dir: dx > 0, cima: true, baixo: false });
        return;
      }
      // fora dos cantos: só vale a diagonal se o dedo estiver mesmo na diagonal
      aplicar({
        esq: dx < -z && ax > ay * 0.55,
        dir: dx > z && ax > ay * 0.55,
        cima: dy < -z && ay > ax * 0.55,
        baixo: dy > z && ay > ax * 0.55,
      });
    }
 
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (id !== null) return;
      id = ev.pointerId;
      try { el.setPointerCapture(id); } catch (_) { /* tudo bem */ }
      vibrar();
      ler(ev);
    });
    el.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) ler(ev); });
    const fim = (ev) => {
      if (ev.pointerId !== id) return;
      id = null;
      aplicar({ esq: false, dir: false, cima: false, baixo: false });
    };
    el.addEventListener('pointerup', fim);
    el.addEventListener('pointercancel', fim);
    el.addEventListener('lostpointercapture', fim);
  }
 
  function montar() {
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);
 
    raiz = document.createElement('div');
    raiz.innerHTML = `
      <div class="tc tc-esq" id="tc-dpad">
        <span class="tc-seta" data-d="cima"></span><span class="tc-seta" data-d="baixo"></span>
        <span class="tc-seta" data-d="esq"></span><span class="tc-seta" data-d="dir"></span>
        <span class="tc-seta" data-d="cima-esq"></span><span class="tc-seta" data-d="cima-dir"></span>
      </div>
      <div class="tc tc-luta">
        <button type="button" class="tc-btn tc-soco" data-a="soco">SOCO</button>
        <button type="button" class="tc-btn tc-chute" data-a="chute">CHUTE</button>
        <button type="button" class="tc-btn tc-esp" data-a="especial">ESP</button>
      </div>
      <div class="tc tc-menu">
        <button type="button" class="tc-btn tc-ok">OK</button>
        <button type="button" class="tc-btn tc-voltar">VOLTAR</button>
      </div>
      <div class="tc tc-topo">
        <button type="button" class="tc-mini tc-tela" aria-label="Tela cheia">${SVG_TELA}</button>
        <button type="button" class="tc-mini tc-pausa" aria-label="Pausar">${SVG_PAUSA}</button>
      </div>`;
    while (raiz.firstChild) document.body.appendChild(raiz.firstChild);
    raiz = document.body;
 
    ligarDirecional(document.getElementById('tc-dpad'));
 
    document.querySelectorAll('.tc-luta .tc-btn').forEach((b) => {
      const a = b.dataset.a;
      ligarBotao(b, () => pressionar(a), () => soltar(a));
    });
 
    const ok = document.querySelector('.tc-ok');
    const voltar = document.querySelector('.tc-voltar');
    ligarBotao(ok, () => enviarTecla('Enter'));
    ligarBotao(voltar, () => enviarTecla(teclaVoltar()));
 
    const pausa = document.querySelector('.tc-pausa');
    ligarBotao(pausa, () => { if (J && tela === 'luta') { soltarTudoToque(); J.abrirMenu(); } });
 
    const telaCheia = document.querySelector('.tc-tela');
    const el = document.documentElement;
    const pedir = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!pedir) {
      telaCheia.style.display = 'none'; // iPhone: use "Adicionar à Tela de Início"
    } else {
      ligarBotao(telaCheia, () => {
        const emTela = document.fullscreenElement || document.webkitFullscreenElement;
        if (emTela) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
        const p = pedir.call(el);
        const trava = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) { /* tudo bem */ } };
        if (p && p.then) p.then(trava).catch(() => {}); else trava();
      });
    }
 
    // segurança: sem esse bloqueio, segurar um botão por muito tempo abre o menu de contexto
    document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest('.tc')) ev.preventDefault(); });
    window.addEventListener('blur', soltarTudoToque);
    document.addEventListener('visibilitychange', () => { if (document.hidden) soltarTudoToque(); });
 
    document.body.dataset.tela = tela;
    ciclo();
  }
 
  function ciclo() {
    requestAnimationFrame(ciclo);
    const nova = telaAtual();
    if (nova !== tela) {
      tela = nova;
      document.body.dataset.tela = tela;
      pararRepeticao();
      const v = document.querySelector('.tc-voltar');
      if (v) v.textContent = (tela === 'cutscene') ? 'PULAR' : 'VOLTAR';
    }
    sincronizar();
  }
 
  function ativar() {
    if (ativo) return;
    ativo = true;
    document.body.classList.add('modo-toque');
    montar();
  }
 
  function iniciar() {
    if (forcar === '1') { ativar(); return; }
    const toque = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ||
      (navigator.maxTouchPoints > 0 && !(window.matchMedia && matchMedia('(hover: hover)').matches));
    if (toque) ativar();
    // celular/tablet que não foi detectado acima: liga no primeiro toque
    window.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'touch') ativar(); }, { passive: true });
  }
 
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();