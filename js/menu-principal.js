/* ==========================================================================
   MENU PRINCIPAL — páginas do menu, configurações, controles e transições (fade).
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */
 
'use strict';
 
/* ---------- Menu principal ---------- */
let telaMenuPrincipal = false;
const menuP = { pagina: 'principal', sel: 0, t: 0, entrouEm: 0, aviso: '', avisoT: 0 };
const fade = { v: 0, dir: 0, cb: null }; // v = opacidade do preto; dir 1 = escurecendo, -1 = clareando
const BTN = { w: 360, h: 60, cx: 630, y0: 372, passo: 80, inclina: 16 };
 
// detecta se o jogo está aberto num celular/tablet (tela de toque, sem teclado físico para 2 jogadores)
const ehCelular = (() => {
  const ua = navigator.userAgent || '';
  const uaMovel = /android|iphone|ipad|ipod|mobile|windows phone/i.test(ua);
  const ipadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; // iPad se passando por Mac
  const toquePrincipal = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches && matchMedia('(hover: none)').matches);
  return uaMovel || ipadOS || toquePrincipal;
})();
 
function fadeOut(cb) { if (fade.dir > 0) return; fade.dir = 1; fade.cb = cb; }
function atualizarFade(dt) {
  if (fade.dir > 0) {
    fade.v = Math.min(1, fade.v + dt * 3.5);
    if (fade.v >= 1) { fade.dir = -1; const cb = fade.cb; fade.cb = null; if (cb) cb(); }
  } else if (fade.dir < 0) {
    fade.v = Math.max(0, fade.v - dt * 3);
    if (fade.v <= 0) fade.dir = 0;
  }
}
 
function abrirMenuPrincipal() {
  campanha.ativa = false; telaInter = null; telaCutscene = false;
  telaMenuPrincipal = true;
  telaSelecao = false; telaArena = false;
  menuP.pagina = 'principal'; menuP.sel = 0; menuP.entrouEm = menuP.t; menuP.aviso = '';
  capturando = null;
  SOM.musica('menu');
  soltarTudo();
}
 
function irPagina(p, selecionado = 0) { menuP.pagina = p; menuP.sel = selecionado; menuP.entrouEm = menuP.t - 0.3; capturando = null; }
 
// página "pai" de cada página (Backspace volta para ela) e qual item dela selecionar ao voltar
const PAI = { arcade: ['principal', 1], config: ['principal', 3], video: ['config', 1], controles: ['config', 2], audio: ['config', 3] };
function voltarPagina() {
  const pai = PAI[menuP.pagina];
  if (pai) irPagina(pai[0], pai[1]);
}
 
function irParaSelecao(m) {
  fadeOut(() => {
    modo = m;
    atualizarRodape();
    atualizarMenu();
    telaMenuPrincipal = false;
    novaPartida();
    abrirSelecao();
  });
}
 
/* ---------- opções: dificuldade, vídeo, controles, áudio ---------- */
function ciclarDificuldade(d) {
  const o = DIF.ordem;
  opcoes.dificuldade = o[(o.indexOf(opcoes.dificuldade) + d + o.length) % o.length];
  salvarOpcoes();
  cpu.resetar();
  atualizarRodape();
}
function itemDificuldade() {
  return {
    rot: () => 'DIFICULDADE: ' + DIF.niveis[opcoes.dificuldade].nome,
    acao: () => ciclarDificuldade(1), ajusta: ciclarDificuldade,
    dica: () => DIF.niveis[opcoes.dificuldade].desc || '',
  };
}
 
function ciclarResolucao(d) {
  const l = OPC.resolucoes;
  opcoes.resolucao = l[(l.findIndex((r) => r.id === opcoes.resolucao) + d + l.length) % l.length].id;
  aplicarVisual(); salvarOpcoes();
}
function alternarTelaCheia() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    else { menuP.aviso = 'TELA CHEIA INDISPONÍVEL'; menuP.avisoT = 1.6; }
  } catch (_) { menuP.aviso = 'TELA CHEIA INDISPONÍVEL'; menuP.avisoT = 1.6; }
}
 
function ajustarVolume(chave, d) {
  const a = opcoes.audio;
  a[chave] = Math.round(limitar01(a[chave] + d * OPC.passoVolume) * 100) / 100;
  SOM.aplicar(); salvarOpcoes();
}
function itemVolume(nome, chave) {
  return {
    rot: () => nome + ' < ' + Math.round(opcoes.audio[chave] * 100) + '% >',
    acao: () => ajustarVolume(chave, opcoes.audio[chave] >= 0.999 ? -10 : 1), // Enter/clique: sobe e, no máximo, volta a zero
    ajusta: (d) => ajustarVolume(chave, d),
  };
}
 
const MAPAS_TECLAS = [['p1', 'P1 (2 JOGADORES)'], ['p2', 'P2 (2 JOGADORES)'], ['solo', 'SOLO (1 JOGADOR)']];
const NOME_ACAO = { esq: 'ESQUERDA', dir: 'DIREITA', cima: 'PULAR', baixo: 'AGACHAR', soco: 'SOCO', chute: 'CHUTE', especial: 'ESPECIAL' };
const ctl = { mapa: 0 };
let capturando = null; // ação esperando uma tecla nova (ou null)
 
function avisar(txt) { menuP.aviso = txt; menuP.avisoT = 1.6; }
 
function capturarTecla(e) {
  const a = capturando;
  if (e.code === 'Escape') { capturando = null; SOM.tocar('menuVoltar'); return; }
  if (['F1', 'F2', 'F3', 'F5', 'F11', 'F12'].includes(e.code)) { avisar('TECLA RESERVADA'); SOM.tocar('menuErro'); return; }
  const id = MAPAS_TECLAS[ctl.mapa][0], m = mapaTeclas(id);
  const outroId = id === 'p1' ? 'p2' : id === 'p2' ? 'p1' : null; // P1 e P2 jogam juntos: não podem repetir tecla
  if (outroId) {
    const mo = mapaTeclas(outroId);
    if (ACOES_TECLAS.some((x) => bateTecla(mo[x], e))) { avisar('JÁ USADA PELO ' + outroId.toUpperCase()); SOM.tocar('menuErro'); return; }
  }
  const antiga = m[a];
  const outra = ACOES_TECLAS.find((x) => x !== a && bateTecla(m[x], e));
  if (outra) m[outra] = antiga; // a tecla já era de outra ação: elas trocam de lugar
  m[a] = { code: e.code };
  capturando = null;
  opcoes.teclas[id] = JSON.parse(JSON.stringify(m));
  salvarOpcoes();
  atualizarRodape();
  SOM.tocar('menuConfirmar');
}
 
function restaurarTeclas() {
  const id = MAPAS_TECLAS[ctl.mapa][0], m = mapaTeclas(id);
  for (const a of ACOES_TECLAS) { if (TECLAS_PADRAO[id][a]) m[a] = JSON.parse(JSON.stringify(TECLAS_PADRAO[id][a])); else delete m[a]; }
  delete opcoes.teclas[id];
  salvarOpcoes();
  atualizarRodape();
  avisar('TECLAS RESTAURADAS');
}
 
// itens de cada página (rot pode ser texto ou função, para botões que mudam de texto)
function paginaMenu() {
  const voltar = { rot: 'VOLTAR', voltar: true, acao: voltarPagina };
  const sn = (v) => (v ? 'SIM' : 'NÃO');
  if (menuP.pagina === 'arcade') {
    const itens = [{ rot: '1 JOGADOR vs CPU', acao: () => irParaSelecao('cpu') }];
    if (!ehCelular) itens.push({ rot: '2 JOGADORES', acao: () => irParaSelecao('2p') }); // 2P local não existe no celular
    itens.push(itemDificuldade(), voltar);
    return { titulo: 'ARCADE', itens };
  }
  if (menuP.pagina === 'config') {
    return { titulo: 'CONFIGURAÇÕES', itens: [
      itemDificuldade(),
      { rot: 'RESOLUÇÃO / VÍDEO', acao: () => irPagina('video') },
      { rot: 'CONTROLES', acao: () => irPagina('controles') },
      { rot: 'ÁUDIO', acao: () => irPagina('audio') },
      voltar,
    ] };
  }
  if (menuP.pagina === 'video') {
    return { titulo: 'RESOLUÇÃO / VÍDEO', itens: [
      { rot: () => 'TAMANHO: ' + resolucaoAtual().nome, acao: () => ciclarResolucao(1), ajusta: ciclarResolucao, dica: () => 'LIMITA O TAMANHO DA JANELA DO JOGO' },
      { rot: () => 'TELA CHEIA: ' + sn(!!document.fullscreenElement), acao: alternarTelaCheia },
      { rot: () => 'PIXELS NÍTIDOS: ' + sn(opcoes.pixelNitido), acao: () => { opcoes.pixelNitido = !opcoes.pixelNitido; aplicarVisual(); salvarOpcoes(); } },
      { rot: () => 'EFEITO DE TV: ' + sn(opcoes.efeitoTV), acao: () => { opcoes.efeitoTV = !opcoes.efeitoTV; aplicarVisual(); salvarOpcoes(); } },
      voltar,
    ] };
  }
  if (menuP.pagina === 'audio') {
    return { titulo: 'ÁUDIO', itens: [
      itemVolume('VOLUME GERAL', 'mestre'),
      itemVolume('MÚSICA', 'musica'),
      itemVolume('EFEITOS', 'efeitos'),
      { rot: () => 'MUDO: ' + sn(opcoes.audio.mudo), acao: () => { opcoes.audio.mudo = !opcoes.audio.mudo; SOM.aplicar(); salvarOpcoes(); } },
      { rot: 'TESTAR SOM', acao: () => {
        if (!SOM.temArquivos()) avisar('AINDA NÃO HÁ ARQUIVOS DE ÁUDIO');
        SOM.tocar('socoAcerta'); SOM.tocar('menuConfirmar');
      } },
      voltar,
    ] };
  }
  if (menuP.pagina === 'controles') {
    const m = mapaTeclas(MAPAS_TECLAS[ctl.mapa][0]);
    const trocarMapa = (d) => { ctl.mapa = (ctl.mapa + d + MAPAS_TECLAS.length) % MAPAS_TECLAS.length; capturando = null; };
    const itens = [{ rot: () => 'MAPA: ' + MAPAS_TECLAS[ctl.mapa][1], acao: () => trocarMapa(1), ajusta: trocarMapa }];
    for (const a of ACOES_TECLAS) {
      itens.push({
        rot: () => NOME_ACAO[a] + ': ' + (capturando === a ? 'APERTE UMA TECLA' : rotuloTecla(m[a])),
        acao: () => { capturando = a; },
        dica: () => 'ENTER MUDA A TECLA · ESC CANCELA',
      });
    }
    itens.push({ rot: 'RESTAURAR PADRÃO', acao: restaurarTeclas });
    itens.push(voltar);
    return { titulo: 'CONTROLES', itens };
  }
  return { titulo: '', itens: [
    { rot: 'CAMPANHA', acao: iniciarCampanha },
    { rot: 'ARCADE', acao: () => irPagina('arcade') },
    itemDificuldade(),
    { rot: 'CONFIGURAÇÕES', acao: () => irPagina('config') },
  ] };
}
 
// posição dos botões: páginas com muitos itens usam botões menores
function geomMenu(n) {
  if (n <= 4) return { y0: BTN.y0, passo: BTN.passo, h: BTN.h, compacto: false };
  if (n === 5) return { y0: BTN.y0, passo: 72, h: 56, compacto: false };
  const y0 = n >= 9 ? 280 : 340;
  const passo = Math.min(BTN.passo, Math.floor((712 - y0) / n));
  return { y0, passo, h: passo - 8, compacto: passo < 60 };
}
 
function ativarMenu() {
  if (fade.dir !== 0) return;
  const it = paginaMenu().itens[menuP.sel];
  if (!it) return;
  SOM.tocar(it.voltar ? 'menuVoltar' : 'menuConfirmar');
  it.acao();
}
 
function menuPrincipalTecla(e) {
  if (fade.dir !== 0) return;
  const itens = paginaMenu().itens;
  const n = itens.length;
  const it = itens[menuP.sel];
  const c = e.code;
  if (c === 'ArrowUp' || c === 'KeyW') { menuP.sel = (menuP.sel + n - 1) % n; SOM.tocar('menuMover'); }
  else if (c === 'ArrowDown' || c === 'KeyS') { menuP.sel = (menuP.sel + 1) % n; SOM.tocar('menuMover'); }
  else if ((c === 'ArrowLeft' || c === 'KeyA') && it && it.ajusta) { it.ajusta(-1); SOM.tocar('menuMover'); }
  else if ((c === 'ArrowRight' || c === 'KeyD') && it && it.ajusta) { it.ajusta(1); SOM.tocar('menuMover'); }
  else if ((c === 'Enter' || c === 'Space' || c === 'KeyF' || e.key === ',') && !e.repeat) ativarMenu();
  else if ((c === 'Backspace' || c === 'KeyG' || e.key === '.') && !e.repeat) { if (menuP.pagina !== 'principal') { SOM.tocar('menuVoltar'); voltarPagina(); } }
  else return;
  e.preventDefault();
}
 
function botaoSobMouse(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * CONFIG.tela.largura / r.width;
  const y = (ev.clientY - r.top) * CONFIG.tela.altura / r.height;
  const n = paginaMenu().itens.length;
  const g = geomMenu(n);
  for (let i = 0; i < n; i++) {
    const by = g.y0 + i * g.passo;
    if (x >= BTN.cx - BTN.w / 2 && x <= BTN.cx + BTN.w / 2 && y >= by && y <= by + g.h) return i;
  }
  return -1;
}
canvas.addEventListener('mousemove', (ev) => {
  if (!telaMenuPrincipal) { canvas.style.cursor = ''; return; }
  const i = botaoSobMouse(ev);
  if (i >= 0 && i !== menuP.sel) { menuP.sel = i; SOM.tocar('menuMover'); }
  canvas.style.cursor = i >= 0 ? 'pointer' : '';
});
canvas.addEventListener('click', (ev) => {
  if (!telaMenuPrincipal || menuAberto || capturando) return;
  const i = botaoSobMouse(ev);
  if (i >= 0) { menuP.sel = i; ativarMenu(); }
});
 
function atualizarMenuPrincipal(dt) {
  menuP.t += dt;
  if (menuP.avisoT > 0) menuP.avisoT -= dt;
}
 
function desenharBotao(rot, x, y, sele, t, hBtn, compacto) {
  const w = BTN.w, h = hBtn || BTN.h, s = BTN.inclina;
  const dx = sele ? 12 + Math.sin(t * 8) * 2 : 0;
  ctx.save();
  ctx.translate(x + dx, y);
  const pts = [[s, 0], [w, 0], [w - s, h], [0, h]];
  poligono(pts);
  if (sele) {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#6a1fc2'); g.addColorStop(1, '#d02fb0');
    ctx.fillStyle = g;
    ctx.shadowColor = '#ff5ad2';
    ctx.shadowBlur = 20 + Math.sin(t * 6) * 6;
  } else {
    ctx.fillStyle = 'rgba(22,8,54,0.82)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = sele ? 4 : 3;
  ctx.strokeStyle = sele ? '#ffd24a' : '#7a2bd0';
  ctx.stroke();
  if (sele && !compacto) { // seta piscando ao lado
    ctx.fillStyle = '#ffd24a';
    const ax = -22 + Math.sin(t * 8) * 4;
    ctx.beginPath(); ctx.moveTo(ax, h / 2 - 12); ctx.lineTo(ax + 16, h / 2); ctx.lineTo(ax, h / 2 + 12); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const tam = compacto ? (rot.length > 24 ? 10 : 12) : (rot.length > 15 ? 15 : 20);
  textoSel(rot, x + dx + w / 2, y + h / 2 + 2, tam, sele ? '#ffffff' : '#e6d0ff');
}
 
function desenharMenuPrincipal() {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura, T = menuP.t;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
 
  // cenário: enquadra a Lorranny (esquerda) e a torre da Crown Corp (direita), com uma deriva lenta
  const bg = imagens[MENU_P.fundo];
  const k = VH / bg.height, sw = VW / k;
  const sx = Math.max(0, Math.min(bg.width - sw, MENU_P.cameraX + Math.sin(T * 0.3) * 12));
  ctx.drawImage(bg, sx, 0, sw, bg.height, 0, 0, VW, VH);
 
  // vinheta + escurecimento embaixo (para os botões)
  const gv = ctx.createRadialGradient(VW / 2, VH * 0.45, VH * 0.35, VW / 2, VH * 0.5, VH * 0.95);
  gv.addColorStop(0, 'rgba(10,2,26,0)'); gv.addColorStop(1, 'rgba(10,2,26,0.6)');
  ctx.fillStyle = gv; ctx.fillRect(0, 0, VW, VH);
  const gb = ctx.createLinearGradient(0, VH * 0.55, 0, VH);
  gb.addColorStop(0, 'rgba(10,2,26,0)'); gb.addColorStop(1, 'rgba(10,2,26,0.7)');
  ctx.fillStyle = gb; ctx.fillRect(0, VH * 0.55, VW, VH * 0.45);
 
  // brasas neon subindo
  for (let i = 0; i < 36; i++) {
    const vel = 18 + (i % 5) * 9;
    const y = VH + 20 - ((T * vel + i * 61) % (VH + 40));
    const x = ((i * 139.7) % VW) + Math.sin(T * 0.8 + i) * 14;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(T * 1.3 + i));
    ctx.fillStyle = i % 3 === 0 ? '#ffd24a' : (i % 3 === 1 ? '#ff5ad2' : '#c9a0ff');
    const t = 2 + (i % 3);
    ctx.fillRect(Math.round(x), Math.round(y), t, t);
  }
  ctx.globalAlpha = 1;
 
  // logo: cai com um "pop" e depois flutua com brilho pulsante
  const logo = imagens[MENU_P.logo];
  const lw = 480, lh = lw * logo.height / logo.width;
  const e = Math.max(0, Math.min(1, (T - menuP.entrouEm - 0.1) / 0.7));
  const ease = 1 - Math.pow(1 - e, 3);
  const esc = 1 + (1 - ease) * 0.6;
  ctx.save();
  ctx.globalAlpha = ease;
  ctx.translate(BTN.cx, 26 + lh / 2 + Math.sin(T * 1.6) * 5 - (1 - ease) * 40);
  ctx.scale(esc, esc);
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 20 + Math.sin(T * 3) * 8;
  ctx.drawImage(logo, -lw / 2, -lh / 2, lw, lh);
  ctx.restore();
 
  // botões entram da direita, um depois do outro
  const pag = paginaMenu();
  const g = geomMenu(pag.itens.length);
  if (pag.titulo) textoSel(pag.titulo, BTN.cx, g.y0 - 26, 13, '#d9b3ff');
  pag.itens.forEach((it, i) => {
    const ent = Math.max(0, Math.min(1, (T - menuP.entrouEm - 0.5 - i * 0.12) / 0.35));
    const ee = 1 - Math.pow(1 - ent, 3);
    if (ee <= 0) return;
    ctx.save();
    ctx.globalAlpha = ee;
    const rot = typeof it.rot === 'function' ? it.rot() : it.rot;
    desenharBotao(rot, BTN.cx - BTN.w / 2 + (1 - ee) * 420, g.y0 + i * g.passo, i === menuP.sel, T, g.h, g.compacto);
    ctx.restore();
  });
 
  const itSel = pag.itens[menuP.sel];
  const dica = itSel && itSel.dica ? (typeof itSel.dica === 'function' ? itSel.dica() : itSel.dica) : '';
  if (dica) textoSel(dica, VW / 2, 758, 10, '#ffe9a8');
  if (menuP.avisoT > 0) {
    if (Math.floor(menuP.avisoT * 8) % 2 === 0) textoSel(menuP.aviso, BTN.cx, 734, 13, '#ff9be6');
  }
  const ajustavel = itSel && itSel.ajusta ? '  ← → AJUSTAM' : '';
  textoSel(pag.titulo ? 'SETAS ESCOLHEM' + ajustavel + '  ENTER CONFIRMA  BACKSPACE VOLTA' : 'SETAS ESCOLHEM' + ajustavel + '   ENTER CONFIRMA', VW / 2, 786, 10, '#d9b3ff');
}
 
function coberturaImagem(im, x, y, w, h, alpha = 1) { // desenha a imagem preenchendo o retângulo (corta o excesso)
  const k = Math.max(w / im.width, h / im.height);
  const sw = w / k, sh = h / k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}
 
function desenharArena() {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  const itens = itensArena(), item = itens[arenaSel.cur];
  desenharFundoSelecao(item.aleatoria ? CONFIG.arena.fundo : item.fundo);
  ctx.imageSmoothingEnabled = true;
 
  const e = Math.min(1, (sel.t - arenaSel.entrouEm) / 0.4), ease = 1 - Math.pow(1 - e, 3);
  ctx.save();
  ctx.globalAlpha = ease;
  ctx.translate(0, (1 - ease) * 36);
 
  ctx.save();
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 16;
  textoSel('SELECIONE A ARENA', VW / 2, 50, 26, '#f5e6ff');
  ctx.restore();
  const n1 = ELENCO[sel.cur[0]].nome, n2 = ELENCO[sel.cur[1]].nome;
  textoSel(n1 + ' (' + rotuloJogador(0) + ')', VW / 2 - 24, 92, 11, COR_P[0], 'right');
  textoSel('vs', VW / 2, 92, 11, '#d9b3ff');
  textoSel(n2 + ' (' + rotuloJogador(1) + ')', VW / 2 + 24, 92, 11, COR_P[1], 'left');
 
  // pré-visualização grande
  const pw = 820, ph = Math.round(pw * CONFIG.tela.altura / CONFIG.arena.largura), px = (VW - pw) / 2, py = 116;
  ctx.fillStyle = '#0b0420';
  ctx.fillRect(px, py, pw, ph);
  if (item.aleatoria) {
    const ciclo = ARENAS[Math.floor(sel.t * 7) % ARENAS.length];
    coberturaImagem(imagens[ciclo.fundo], px, py, pw, ph, 0.35);
    textoSel('?', VW / 2, py + ph / 2, 150 * (1 + Math.sin(sel.t * 4) * 0.05), '#f5e6ff');
  } else {
    const im = imagens[item.fundo];
    const k = Math.min(1, (sel.t - arenaSel.mudouEm) / 0.25);
    if (k < 1) coberturaImagem(imagens[itens[arenaSel.prev].fundo || ARENAS[0].fundo], px, py, pw, ph);
    coberturaImagem(im, px, py, pw, ph, k);
  }
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#b04bff';
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 20;
  ctx.strokeRect(px, py, pw, ph);
  ctx.restore();
  textoSel(item.nome, VW / 2, py + ph + 40, 24, '#ffd24a');
 
  // miniaturas
  const cols = colunasArena(), tw = 200, th = 86, gap = 22;
  const rows = Math.ceil(itens.length / cols);
  const gw = cols * tw + (cols - 1) * gap, gx = VW / 2 - gw / 2, gy = py + ph + 80;
  itens.forEach((it, i) => {
    const x = gx + (i % cols) * (tw + gap), y = gy + Math.floor(i / cols) * (th + gap);
    const sele = i === arenaSel.cur;
    ctx.fillStyle = '#160836';
    ctx.fillRect(x, y, tw, th);
    if (it.aleatoria) textoSel('?', x + tw / 2, y + th / 2 - 4, 44, sele ? '#f5e6ff' : '#5b4590');
    else coberturaImagem(imagens[it.fundo], x, y, tw, th, sele ? 1 : 0.55);
    ctx.save();
    ctx.lineWidth = sele ? 5 : 3;
    ctx.strokeStyle = sele ? '#35e0ff' : '#5a2f9a';
    if (sele) { ctx.shadowColor = '#35e0ff'; ctx.shadowBlur = 16; }
    ctx.strokeRect(x, y, tw, th);
    ctx.restore();
  });
 
  if (modo === 'cpu') {
    textoSel('SETAS ESCOLHEM   A CONFIRMA   S VOLTA   ENTER CONFIRMA', VW / 2, 760, 10, '#d9b3ff');
  } else {
    textoSel('A D / SETAS ESCOLHEM   F ou , CONFIRMA   G ou . VOLTA', VW / 2, 760, 10, '#d9b3ff');
  }
  textoSel('ESC  MENU', VW / 2, 790, 10, '#8a6cc0');
  ctx.restore();
}
 
// tela "VS": a arena escolhida ao fundo e os dois lutadores se encarando
function desenharVS() {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  const prog = 1 - sel.vsT / CONFIG.selecao.tempoVS;
  const ent = 1 - Math.pow(1 - Math.min(1, prog * 3), 3);
  const ar = ARENAS[arenaFinal] || ARENAS[0];
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#0b0420';
  ctx.fillRect(0, 0, VW, VH);
  coberturaImagem(imagens[ar.fundo], 0, 0, VW, VH, 0.45);
  const gv = ctx.createLinearGradient(0, 0, 0, VH);
  gv.addColorStop(0, 'rgba(18,6,46,0.85)');
  gv.addColorStop(0.55, 'rgba(48,12,96,0.35)');
  gv.addColorStop(1, 'rgba(12,3,30,0.9)');
  ctx.fillStyle = gv;
  ctx.fillRect(0, 0, VW, VH);
 
  ctx.save();
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 16;
  textoSel('PREPARAR PARA LUTAR!', VW / 2, 50, 26, '#f5e6ff');
  ctx.restore();
 
  const baseY = 650;
  for (let p = 0; p < 2; p++) {
    const el = ELENCO[sel.cur[p]], esq = p === 0;
    const x = (esq ? 290 : VW - 290) + (esq ? -1 : 1) * (1 - ent) * 560;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, baseY - 4, 150, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const [folha, idx] = quadroDeIdle(el.def, sel.t);
    desenharQuadro(el.def, folha, idx, x, baseY, esq, 1);
    textoSel(el.nome, x, baseY + 44, 22, '#f5e6ff');
    const tag = rotuloJogador(p) === 'CPU' ? 'COMPUTADOR' : 'PLAYER ' + (p + 1);
    textoSel(tag, x, baseY + 80, 13, COR_P[p]);
  }
 
  const pop = 1 + Math.max(0, 1 - prog * 5) * 0.9;
  ctx.save();
  ctx.shadowColor = '#ff5ad2';
  ctx.shadowBlur = 30;
  textoSel('VS', VW / 2, 300, 150 * pop, '#ffd24a');
  ctx.restore();
  textoSel(ar.nome, VW / 2, 760, 14, '#d9b3ff');
}