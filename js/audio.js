/* ==========================================================================
   ÁUDIO — SOM.tocar / SOM.musica, volumes e fade.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- ÁUDIO ----------
   SOM.tocar('nome')   toca um efeito de CONFIG.audio.efeitos
   SOM.musica('nome')  troca a música (CONFIG.audio.musicas) com fade; null/inexistente = silêncio
   Arquivo ausente ou nome sem caminho = não faz nada (sem erro). */
const SOM = (() => {
  const A = CONFIG.audio;
  const arquivos = {};       // url → { el, falhou }
  let atual = null;          // { nome, rec, nivel, alvo }
  const saindo = [];         // músicas em fade-out
  let pausado = false;
  let desbloqueado = false;
 
  function obter(url, loop) {
    let r = arquivos[url];
    if (r) return r;
    r = { falhou: false, el: null };
    arquivos[url] = r;
    try {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = !!loop;
      el.addEventListener('error', () => { r.falhou = true; });
      el.src = url;
      r.el = el;
    } catch (_) { r.falhou = true; }
    return r;
  }
 
  function volMusica() {
    const a = opcoes.audio;
    return a.mudo ? 0 : a.mestre * a.musica * (pausado ? A.volumePausa : 1);
  }
  function volEfeito(v) {
    const a = opcoes.audio;
    return a.mudo ? 0 : limitar01(a.mestre * a.efeitos * v);
  }
 
  function normalizar(def) { // → { url, vol } ou null
    if (!def) return null;
    if (Array.isArray(def)) return normalizar(def[Math.floor(Math.random() * def.length)]);
    if (typeof def === 'string') return { url: def, vol: 1 };
    if (def.arquivo) return { url: def.arquivo, vol: def.volume === undefined ? 1 : def.volume };
    return null;
  }
 
  let ativos = 0;
  function tocar(nome) {
    const d = normalizar(A.efeitos[nome]);
    if (!d || ativos > 14) return;
    const r = obter(d.url, false);
    if (r.falhou || !r.el) return;
    const v = volEfeito(d.vol);
    if (v <= 0) return;
    try {
      const n = r.el.cloneNode();
      n.volume = v;
      ativos++;
      const fim = () => { ativos = Math.max(0, ativos - 1); };
      n.addEventListener('ended', fim);
      n.addEventListener('error', fim);
      const pr = n.play();
      if (pr && pr.catch) pr.catch(() => fim());
    } catch (_) { /* ignora */ }
  }
 
  function iniciar(m) {
    if (!m.rec.el || m.rec.falhou) return;
    try {
      m.rec.el.currentTime = 0;
      m.rec.el.volume = limitar01(m.nivel * volMusica()); // começa no volume do fade (0), sem estouro
      const pr = m.rec.el.play();
      if (pr && pr.catch) pr.catch(() => { /* bloqueado até o primeiro toque: desbloquear() tenta de novo */ });
    } catch (_) { /* ignora */ }
  }
 
  function musica(nome) {
    if (atual && atual.nome === nome) return;
    const url = A.musicas[nome];
    if (nome === 'selecao' && !url) return; // sem faixa própria: continua a do menu
    if (atual) { atual.alvo = 0; saindo.push(atual); atual = null; }
    if (!url) return;
    const rec = obter(url, true);
    atual = { nome, rec, nivel: 0, alvo: 1 };
    if (desbloqueado) iniciar(atual);
  }
 
  function aplicar() {
    const v = volMusica();
    for (const m of [atual, ...saindo]) if (m && m.rec.el) m.rec.el.volume = limitar01(m.nivel * v);
  }
 
  function atualizar(dt) {
    const passo = dt / Math.max(0.05, A.fadeMusica);
    if (atual) {
      atual.nivel = Math.min(1, atual.nivel + passo);
      if (atual.rec.el && atual.rec.el.paused && desbloqueado && !atual.rec.falhou && !atual.parouFim) iniciar(atual);
    }
    for (let i = saindo.length - 1; i >= 0; i--) {
      const m = saindo[i];
      m.nivel = Math.max(0, m.nivel - passo);
      if (m.nivel <= 0) { if (m.rec.el) m.rec.el.pause(); saindo.splice(i, 1); }
    }
    aplicar();
  }
 
  function desbloquear() {
    if (desbloqueado) return;
    desbloqueado = true;
    if (atual) iniciar(atual);
  }
 
  function precarregar() {
    for (const url of Object.values(A.musicas)) if (url) obter(url, true);
    for (const def of Object.values(A.efeitos)) {
      const lista = Array.isArray(def) ? def : [def];
      for (const d of lista) { const n = normalizar(d); if (n) obter(n.url, false); }
    }
  }
 
  // há algum arquivo configurado (para o botão "testar som")
  function temArquivos() {
    return Object.values(A.musicas).some(Boolean) || Object.values(A.efeitos).some(Boolean);
  }
 
  return { tocar, musica, atualizar, aplicar, desbloquear, precarregar, temArquivos, pausa(b) { pausado = !!b; aplicar(); } };
})();
 
