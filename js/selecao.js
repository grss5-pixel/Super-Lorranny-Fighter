/* ==========================================================================
   SELEÇÃO — escolha de personagens e de arena, tela "VS".
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- Seleção de personagens ---------- */
let telaSelecao = false;
// cur = personagem sob o cursor de cada jogador · ok = já confirmou · vsT = contagem da tela "VS"
const sel = { cur: [0, 1], ok: [false, false], t: 0, vsT: null, cpuT: 0, ciclo: 0, tremer: [0, 0], flash: [0, 0], irArenaT: null };
// etapa 2: seleção de arena
let telaArena = false;
let arenaFinal = 0; // índice (em ARENAS) da arena escolhida
const arenaSel = { cur: 0, prev: 0, mudouEm: -9, entrouEm: 0 };
 
function indicesLivres() { return ELENCO.map((e, i) => i).filter((i) => !ELENCO[i].bloqueado); }
function colunasSelecao() { return Math.max(1, Math.min(ELENCO.length, CONFIG.selecao.colunas)); }
 
function abrirSelecao() {
  campanha.ativa = false; telaInter = null; telaCutscene = false;
  telaSelecao = true;
  telaArena = false;
  SOM.musica('selecao');
  sel.ok = [false, false];
  sel.vsT = null; sel.cpuT = 0; sel.ciclo = 0; sel.irArenaT = null;
  sel.tremer = [0, 0]; sel.flash = [0, 0];
  soltarTudo();
  atualizarRodape();
}
 
function moverCursor(p, dx, dy) {
  const n = ELENCO.length, cols = colunasSelecao();
  SOM.tocar('menuMover');
  let i = sel.cur[p];
  if (dx) i = (i + dx + n) % n;
  if (dy) {
    const t = i + dy * cols;
    if (t >= 0 && t < n) i = t;
    else if (dy > 0) i = i % cols;                                      // passou da última linha: volta para a primeira
    else i = Math.floor((n - 1 - (i % cols)) / cols) * cols + (i % cols); // passou da primeira: vai para a última
  }
  sel.cur[p] = i;
}
 
function confirmarSelecao(p) {
  if (sel.ok[p]) return;
  if (ELENCO[sel.cur[p]].bloqueado) { sel.tremer[p] = 0.3; return; }
  if (!CONFIG.selecao.permitirEspelho && sel.ok[1 - p] && sel.cur[1 - p] === sel.cur[p]) { sel.tremer[p] = 0.3; return; }
  sel.ok[p] = true;
  SOM.tocar('menuConfirmar');
  sel.flash[p] = 0.35;
  if (modo === 'cpu' && p === 0) { sel.cpuT = CONFIG.selecao.tempoCpu; sel.ciclo = 0; } // o computador "sorteia"
}
 
// cancela a escolha do jogador p e deixa ele trocar de personagem
function cancelarSelecao(p) {
  SOM.tocar('menuVoltar');
  sel.ok[p] = false;
  sel.irArenaT = null;
  sel.tremer[p] = 0;
  if (modo === 'cpu') { sel.ok[1] = false; sel.cpuT = 0; }
}
 
/* ---------- etapa 2: seleção de arena ---------- */
function itensArena() {
  return ARENAS.length > 1 ? [...ARENAS, { id: 'aleatoria', nome: 'ALEATÓRIA', aleatoria: true }] : ARENAS;
}
function colunasArena() { return Math.min(itensArena().length, 4); }
 
function abrirArena() {
  telaArena = true;
  sel.irArenaT = null;
  arenaSel.entrouEm = sel.t;
  arenaSel.mudouEm = -9;
  soltarTudo();
}
 
function voltarParaLutadores() {
  SOM.tocar('menuVoltar');
  telaArena = false;
  sel.ok = [false, false]; sel.cpuT = 0; sel.irArenaT = null; sel.flash = [0, 0];
}
 
function moverArena(dx, dy) {
  const n = itensArena().length, cols = colunasArena();
  SOM.tocar('menuMover');
  let i = arenaSel.cur;
  if (dx) i = (i + dx + n) % n;
  if (dy) { const t = i + dy * cols; if (t >= 0 && t < n) i = t; }
  if (i !== arenaSel.cur) { arenaSel.prev = arenaSel.cur; arenaSel.cur = i; arenaSel.mudouEm = sel.t; }
}
 
function confirmarArena() {
  SOM.tocar('menuConfirmar');
  const it = itensArena()[arenaSel.cur];
  arenaFinal = it.aleatoria ? Math.floor(Math.random() * ARENAS.length) : arenaSel.cur;
  sel.vsT = CONFIG.selecao.tempoVS; // tela "VS" e depois a luta
}
 
function arenaTecla(e) {
  if (e.code === 'Enter') { e.preventDefault(); if (!e.repeat) confirmarArena(); return; }
  if (e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) voltarParaLutadores(); return; }
  const b = acharAcao(e);
  if (!b) return;
  e.preventDefault();
  const a = b[1];
  if (a === 'esq') moverArena(-1, 0);
  else if (a === 'dir') moverArena(1, 0);
  else if (a === 'cima') moverArena(0, -1);
  else if (a === 'baixo') moverArena(0, 1);
  else if (a === 'soco' && !e.repeat) confirmarArena();
  else if (a === 'chute' && !e.repeat) voltarParaLutadores();
}
 
function selecaoTecla(e) {
  if (sel.vsT !== null) return; // já está na tela "VS"
  if (telaArena) { arenaTecla(e); return; }
  if (e.code === 'Enter') { e.preventDefault(); if (!e.repeat) confirmarSelecao(0); return; }
  if (e.code === 'Backspace') {
    e.preventDefault();
    if (e.repeat) return;
    if (!sel.ok[0] && !sel.ok[1]) fadeOut(abrirMenuPrincipal); // ninguém escolheu ainda: volta ao menu principal
    else { cancelarSelecao(1); cancelarSelecao(0); }
    return;
  }
  const b = acharAcao(e);
  if (!b) return;
  e.preventDefault();
  const [j, a] = b;
  const p = j === 'p1' ? 0 : 1;
  if (sel.ok[p]) { if (a === 'chute' && !e.repeat) cancelarSelecao(p); return; }
  if (a === 'esq') moverCursor(p, -1, 0);
  else if (a === 'dir') moverCursor(p, 1, 0);
  else if (a === 'cima') moverCursor(p, 0, -1);
  else if (a === 'baixo') moverCursor(p, 0, 1);
  else if (a === 'soco' && !e.repeat) confirmarSelecao(p);
}
 
function atualizarSelecao(dt) {
  sel.t += dt;
  for (let p = 0; p < 2; p++) { sel.tremer[p] = Math.max(0, sel.tremer[p] - dt); sel.flash[p] = Math.max(0, sel.flash[p] - dt); }
 
  if (sel.cpuT > 0) { // o computador embaralha o cursor e trava num personagem
    sel.cpuT -= dt;
    sel.ciclo -= dt;
    if (sel.ciclo <= 0) {
      sel.ciclo = 0.07;
      const livres = indicesLivres();
      sel.cur[1] = livres[Math.floor(Math.random() * livres.length)];
    }
    if (sel.cpuT <= 0) {
      let livres = indicesLivres();
      if (!CONFIG.selecao.permitirEspelho && livres.length > 1) livres = livres.filter((i) => i !== sel.cur[0]);
      sel.cur[1] = livres[Math.floor(Math.random() * livres.length)];
      sel.ok[1] = true;
      sel.flash[1] = 0.35;
    }
  }
 
  // os dois prontos: espera um instante (dá para cancelar) e abre a seleção de arena
  if (sel.ok[0] && sel.ok[1] && !telaArena && sel.vsT === null) {
    if (sel.irArenaT === null) sel.irArenaT = CONFIG.selecao.tempoPronto ?? 0.8;
    sel.irArenaT -= dt;
    if (sel.irArenaT <= 0) abrirArena();
  }
  if (sel.vsT !== null) {
    sel.vsT -= dt;
    if (sel.vsT <= 0) iniciarLuta();
  }
}
 
function iniciarLuta() { comecarLuta(ELENCO[sel.cur[0]], ELENCO[sel.cur[1]], arenaFinal); }
 
// monta os dois lutadores e começa a partida (usada pela seleção do arcade e pela campanha)
function comecarLuta(e1, e2, idxArena) {
  CONFIG.hud.nomeEsq = e1.nome;  CONFIG.hud.nomeDir = e2.nome;
  CONFIG.hud.retratoEsq = e1.retrato;  CONFIG.hud.retratoDir = e2.retrato;
  lorranny = new Lutador(e1.def, CONFIG.arena.inicioEsq, true);   // "lorranny" = jogador 1 (esquerda)
  vitor = new Lutador(e2.def, CONFIG.arena.inicioDir, false);     // "vitor" = jogador 2 (direita)
  lorranny.oponente = vitor;
  vitor.oponente = lorranny;
  const ar = ARENAS[idxArena] || ARENAS[0];
  CONFIG.arena.fundo = ar.fundo;
  SOM.musica(ar.musica && CONFIG.audio.musicas[ar.musica] ? ar.musica : 'luta');
  CONFIG.arena.chaoY = ar.chaoY !== undefined ? ar.chaoY : CHAO_Y_PADRAO;
  mostrarTags = (e1 === e2 || !!CONFIG.selecao.tagSempre) && !campanha.ativa; // mesmo personagem nos dois lados: mostra P1/P2
  telaSelecao = false;
  telaArena = false;
  telaInter = null;
  telaCutscene = false;
  sel.vsT = null;
  novaPartida();
  atualizarRodape();
  canvas.focus();
}
 
// quadro do "parado" do personagem num instante t (segundos), para animar a pose na seleção
function quadroDeIdle(def, t) {
  const a = def.animacoes.parado;
  const dur = Array.isArray(a.duracao) ? a.duracao : a.sequencia.map(() => a.duracao);
  const total = dur.reduce((x, y) => x + y, 0) || 1;
  let m = (t * 1000) % total;
  for (let i = 0; i < a.sequencia.length; i++) {
    if (m < dur[i]) return [a.folha, a.sequencia[i]];
    m -= dur[i];
  }
  return [a.folha, a.sequencia[0]];
}
 
function textoSel(txt, x, y, tam, cor, alinha = 'center', contorno = '#12062e') {
  ctx.save();
  ctx.font = `${tam}px ${FONTE}`;
  ctx.textAlign = alinha;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, tam / 4);
  ctx.strokeStyle = contorno;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = cor;
  ctx.fillText(txt, x, y);
  ctx.restore();
}
 
function rotuloCancelar(p) { return modo === 'cpu' ? 'S' : (p === 0 ? 'G' : '.'); }
const COR_P = ['#35e0ff', '#ffb02e']; // cursor do P1 (ciano) e do P2 (âmbar)
const PAINEL = { y: 92, w: 330, h: 528 };
 
function geometriaGrade() {
  const VW = CONFIG.tela.largura;
  const n = ELENCO.length, cols = colunasSelecao(), gap = 12;
  const cell = Math.min(112, Math.floor((346 - (cols - 1) * gap) / cols));
  const rows = Math.ceil(n / cols);
  const gw = cols * cell + (cols - 1) * gap, gh = rows * cell + (rows - 1) * gap;
  return { cols, gap, cell, gx0: VW / 2 - gw / 2, gy0: PAINEL.y + PAINEL.h / 2 - gh / 2 + 24 };
}
 
function desenharPainelSelecao(p) {
  const VW = CONFIG.tela.largura;
  const esq = p === 0;
  const x0 = esq ? 24 : VW - 24 - PAINEL.w, cx = x0 + PAINEL.w / 2;
  const cor = COR_P[p];
  const escondido = modo === 'cpu' && p === 1 && !sel.ok[0] && sel.cpuT <= 0 && !sel.ok[1];
  const e = ELENCO[sel.cur[p]];
  const tremor = sel.tremer[p] > 0 ? Math.sin(sel.t * 90) * 5 : 0;
 
  ctx.save();
  ctx.translate(tremor, 0);
 
  // painel
  const g = ctx.createLinearGradient(0, PAINEL.y, 0, PAINEL.y + PAINEL.h);
  g.addColorStop(0, 'rgba(28,10,66,0.55)');
  g.addColorStop(1, 'rgba(70,20,120,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, PAINEL.y, PAINEL.w, PAINEL.h);
  if (sel.flash[p] > 0) { ctx.fillStyle = `rgba(255,255,255,${sel.flash[p] * 1.4})`; ctx.fillRect(x0, PAINEL.y, PAINEL.w, PAINEL.h); }
  ctx.lineWidth = 4;
  ctx.strokeStyle = cor;
  ctx.shadowColor = cor;
  ctx.shadowBlur = sel.ok[p] ? 22 : 8;
  ctx.strokeRect(x0, PAINEL.y, PAINEL.w, PAINEL.h);
  ctx.shadowBlur = 0;
 
  textoSel(modo === 'cpu' && p === 1 ? 'COMPUTADOR' : 'PLAYER ' + (p + 1), x0 + 16, PAINEL.y + 26, 14, cor, 'left');
 
  // chão
  const baseY = PAINEL.y + PAINEL.h - 86;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(cx, baseY - 4, 120, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
 
  // personagem
  if (escondido || e.bloqueado) {
    const pulso = 1 + Math.sin(sel.t * 4) * 0.05;
    textoSel('?', cx, baseY - 190, 170 * pulso, escondido ? '#8a6cc0' : '#5b4590');
    if (e.bloqueado && !escondido) textoSel('EM BREVE', cx, baseY - 60, 14, '#d9b3ff');
  } else {
    const [folha, idx] = quadroDeIdle(e.def, sel.t);
    // encolhe o personagem se ele for largo/alto demais para o painel (pode passar um pouco das bordas)
    const fo = e.def.folhas[folha];
    const dw = fo.quadros[idx][2] * fo.escala * ESCALA_GERAL, dh = fo.quadros[idx][3] * fo.escala * ESCALA_GERAL;
    const k = Math.min(0.95, (PAINEL.w + 40) / dw, 410 / dh) * (1 + sel.flash[p] * 0.25);
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(k, k);
    desenharQuadro(e.def, folha, idx, 0, 0, esq, 1);
    ctx.restore();
  }
 
  // nome
  const nome = escondido ? '???' : e.nome;
  textoSel(nome, cx, PAINEL.y + PAINEL.h - 50, 22, '#f5e6ff');
  if (sel.ok[p]) {
    textoSel(Math.floor(sel.t * 4) % 2 === 0 ? 'PRONTO!' : (rotuloCancelar(p) + ' = TROCAR'), cx, PAINEL.y + PAINEL.h - 20, 12, cor);
  }
  ctx.restore();
}
 
function desenharGradeSelecao() {
  const { cols, gap, cell, gx0, gy0 } = geometriaGrade();
  const tam = Math.max(8, Math.floor(cell / 11));
 
  ELENCO.forEach((e, i) => {
    const x = gx0 + (i % cols) * (cell + gap), y = gy0 + Math.floor(i / cols) * (cell + gap);
    ctx.fillStyle = '#160836';
    ctx.fillRect(x, y, cell, cell);
    if (e.bloqueado) {
      textoSel('?', x + cell / 2, y + cell / 2 - 6, cell * 0.55, '#4a3a78');
      textoSel('EM BREVE', x + cell / 2, y + cell - 14, tam, '#8a6cc0');
    } else {
      const im = imagens[e.retrato];
      if (im) {
        const lado = Math.min(im.width, im.height);
        ctx.drawImage(im, (im.width - lado) / 2, 0, lado, lado, x + 4, y + 4, cell - 8, cell - 8);
      }
      const gr = ctx.createLinearGradient(0, y + cell - 26, 0, y + cell);
      gr.addColorStop(0, 'rgba(10,2,26,0)');
      gr.addColorStop(1, 'rgba(10,2,26,0.9)');
      ctx.fillStyle = gr;
      ctx.fillRect(x + 4, y + cell - 30, cell - 8, 26);
      textoSel(e.nome, x + cell / 2, y + cell - 14, tam, '#f5e6ff');
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5a2f9a';
    ctx.strokeRect(x, y, cell, cell);
  });
 
  // cursores (o do computador só aparece depois que o P1 confirma)
  for (let p = 0; p < 2; p++) {
    if (modo === 'cpu' && p === 1 && !sel.ok[0]) continue;
    const i = sel.cur[p];
    const x = gx0 + (i % cols) * (cell + gap), y = gy0 + Math.floor(i / cols) * (cell + gap);
    const inset = p === 0 ? -5 : 1; // quando os dois estão no mesmo quadro, um fica por fora do outro
    const piscar = sel.ok[p] || Math.sin(sel.t * 12) > -0.2;
    if (piscar) {
      ctx.save();
      ctx.lineWidth = sel.ok[p] ? 6 : 4;
      ctx.strokeStyle = COR_P[p];
      ctx.shadowColor = COR_P[p];
      ctx.shadowBlur = sel.ok[p] ? 22 : 12;
      ctx.strokeRect(x + inset, y + inset, cell - inset * 2, cell - inset * 2);
      ctx.restore();
    }
    const rotulo = modo === 'cpu' && p === 1 ? 'CPU' : (p + 1) + 'P';
    const lx = p === 0 ? x - 5 : x + cell + 5 - 44;
    ctx.fillStyle = COR_P[p];
    ctx.fillRect(lx, y - 28, 44, 22);
    textoSel(rotulo, lx + 22, y - 17, 12, '#12062e', 'center', 'rgba(0,0,0,0)');
  }
}
 
// fundo da seleção: cenário escurecido + faixas diagonais em movimento
function desenharFundoSelecao(url) {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura, T = sel.t;
  ctx.fillStyle = '#0b0420';
  ctx.fillRect(0, 0, VW, VH);
  const bg = imagens[url];
  if (bg) {
    const k = Math.max(VW / bg.width, VH / bg.height);
    ctx.globalAlpha = 0.35;
    ctx.drawImage(bg, (VW - bg.width * k) / 2, (VH - bg.height * k) / 2, bg.width * k, bg.height * k);
    ctx.globalAlpha = 1;
  }
  const gv = ctx.createLinearGradient(0, 0, 0, VH);
  gv.addColorStop(0, 'rgba(18,6,46,0.88)');
  gv.addColorStop(0.5, 'rgba(48,12,96,0.5)');
  gv.addColorStop(1, 'rgba(12,3,30,0.94)');
  ctx.fillStyle = gv;
  ctx.fillRect(0, 0, VW, VH);
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#d58cff';
  for (let i = 0; i < 9; i++) {
    const x = ((i * 190 + T * 50) % (VW + 380)) - 190;
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 80, 0); ctx.lineTo(x - 140, VH); ctx.lineTo(x - 220, VH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
 
}
 
function desenharSelecao() {
  if (sel.vsT !== null) { desenharVS(); return; }
  if (telaArena) { desenharArena(); return; }
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  const T = sel.t;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
 
  desenharFundoSelecao(CONFIG.arena.fundo);
 
  // título
  ctx.save();
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 16;
  textoSel(sel.vsT !== null ? 'PREPARAR PARA LUTAR!' : 'SELECIONE O LUTADOR', VW / 2, 50, 26, '#f5e6ff');
  ctx.restore();
 
  desenharPainelSelecao(0);
  desenharPainelSelecao(1);
 
  if (sel.vsT === null) {
    ctx.save();
    ctx.shadowColor = '#ff5ad2';
    ctx.shadowBlur = 18;
    textoSel('VS', VW / 2, 168, 54, '#ffd24a');
    ctx.restore();
    desenharGradeSelecao();
  }
 
  // dicas de controle
  if (sel.vsT !== null) {
    // na tela "VS" não mostra as dicas
  } else if (modo === 'cpu') {
    textoSel('P1  SETAS MOVER   A CONFIRMA   S CANCELA   ENTER CONFIRMA', VW / 2, 690, 11, '#d9b3ff');
  } else {
    textoSel('P1  A D W S MOVER   F CONFIRMA   G CANCELA   (ENTER CONFIRMA)', VW / 2, 680, 11, COR_P[0]);
    textoSel('P2  SETAS MOVER   , CONFIRMA   . CANCELA', VW / 2, 712, 11, COR_P[1]);
  }
  if (sel.vsT === null) textoSel('ESC  MENU', VW / 2, 760, 10, '#8a6cc0');
 
  // tela "VS": escurece e mostra o confronto
  if (sel.vsT !== null) {
    const prog = 1 - sel.vsT / CONFIG.selecao.tempoVS;
    ctx.fillStyle = `rgba(8,2,22,${0.6 * Math.min(1, prog * 4)})`;
    ctx.fillRect(0, 0, VW, VH);
    const pop = 1 + Math.max(0, 1 - prog * 5) * 0.9;
    ctx.save();
    ctx.shadowColor = '#ff5ad2';
    ctx.shadowBlur = 30;
    textoSel('VS', VW / 2, VH / 2 - 20, 150 * pop, '#ffd24a');
    ctx.restore();
    textoSel(ELENCO[sel.cur[0]].nome, VW / 2, VH / 2 + 80, 20, COR_P[0]);
    textoSel(ELENCO[sel.cur[1]].nome, VW / 2, VH / 2 + 116, 20, COR_P[1]);
  }
}
 
