/* ==========================================================================
   OPÇÕES — preferências do jogador salvas no navegador (dificuldade, vídeo, áudio, teclas).
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- Opções do jogador (salvas no navegador) ---------- */
const OPC = CONFIG.opcoes;
const DIF = CONFIG.dificuldade;
const ACOES_TECLAS = ['esq', 'dir', 'cima', 'baixo', 'soco', 'chute', 'especial'];
const TECLAS_PADRAO = JSON.parse(JSON.stringify({ p1: CONFIG.controles.p1, p2: CONFIG.controles.p2, solo: CONFIG.controlesSolo.p1 }));
const opcoes = {
  dificuldade: DIF.padrao,
  resolucao: OPC.resolucaoPadrao,
  pixelNitido: !!OPC.pixelNitido,
  efeitoTV: OPC.efeitoTV !== false,
  audio: Object.assign({ mestre: 0.8, musica: 0.6, efeitos: 0.9 }, CONFIG.audio.volumePadrao, { mudo: false }),
  teclas: {}, // só os mapas que o jogador alterou: { p1: {...}, p2: {...}, solo: {...} }
};
const limitar01 = (v) => Math.max(0, Math.min(1, v));
function mapaTeclas(id) { return id === 'solo' ? CONFIG.controlesSolo.p1 : CONFIG.controles[id]; }
 
function salvarOpcoes() {
  try { localStorage.setItem(OPC.chave, JSON.stringify(opcoes)); } catch (_) { /* sem armazenamento: tudo bem */ }
}
 
function carregarOpcoes() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(OPC.chave)); } catch (_) { d = null; }
  if (!d || typeof d !== 'object') return;
  if (DIF.niveis[d.dificuldade]) opcoes.dificuldade = d.dificuldade;
  if (OPC.resolucoes.some((r) => r.id === d.resolucao)) opcoes.resolucao = d.resolucao;
  if (typeof d.pixelNitido === 'boolean') opcoes.pixelNitido = d.pixelNitido;
  if (typeof d.efeitoTV === 'boolean') opcoes.efeitoTV = d.efeitoTV;
  if (d.audio && typeof d.audio === 'object') {
    for (const k of ['mestre', 'musica', 'efeitos']) if (typeof d.audio[k] === 'number') opcoes.audio[k] = limitar01(d.audio[k]);
    if (typeof d.audio.mudo === 'boolean') opcoes.audio.mudo = d.audio.mudo;
  }
  if (d.teclas && typeof d.teclas === 'object') {
    for (const id of ['p1', 'p2', 'solo']) {
      const salvo = d.teclas[id];
      if (!salvo) continue;
      const m = mapaTeclas(id);
      for (const a of ACOES_TECLAS) if (salvo[a] && typeof salvo[a].code === 'string') m[a] = { code: salvo[a].code };
      opcoes.teclas[id] = JSON.parse(JSON.stringify(m));
    }
  }
}
 
function resolucaoAtual() { return OPC.resolucoes.find((r) => r.id === opcoes.resolucao) || OPC.resolucoes[0]; }
 
// aplica na tela: tamanho da janela do jogo, pixels nítidos e efeito de TV
function aplicarVisual() {
  const r = resolucaoAtual();
  palco.style.maxWidth = r.largura ? r.largura + 'px' : '';
  canvas.style.imageRendering = opcoes.pixelNitido ? 'pixelated' : '';
  palco.classList.toggle('sem-crt', !opcoes.efeitoTV);
}
 
