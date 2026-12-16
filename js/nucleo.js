/* ==========================================================================
   NÚCLEO — referências do DOM, imagens, constantes da partida/campanha e carregamento de recursos.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

const canvas = document.getElementById('jogo');
const ctx = canvas.getContext('2d');
const avisoCarregando = document.getElementById('carregando');
const menuEl = document.getElementById('menu');
const menuModo = document.getElementById('menu-modo');
const menuBotoes = [...menuEl.querySelectorAll('button')];
const ctrlP1 = document.getElementById('ctrl-p1');
const ctrlP2 = document.getElementById('ctrl-p2');
const palco = document.querySelector('.palco');
 
/* ------------------------------------------------------------------ 1 */
const imagens = {};
 
// Arenas da tela de seleção de arena (CONFIG.arenas). Sem a lista, usa só a arena padrão.
const ARENAS = (CONFIG.arenas && CONFIG.arenas.length)
  ? CONFIG.arenas
  : [{ id: 'padrao', nome: 'ARENA', fundo: CONFIG.arena.fundo }];
const CHAO_Y_PADRAO = CONFIG.arena.chaoY;
// Partida: coroas (vidas) de cada lutador e tempos dos banners
const PARTIDA = Object.assign({
  coroas: 3,           // quem perder todas as coroas primeiro perde a partida
  tempoRound: 1.3,     // segundos do banner "ROUND N"
  tempoFight: 0.8,     // segundos do banner "FIGHT!"
  tempoVitoria: 3.4,   // segundos da tela de vitória da partida
}, CONFIG.partida || {});
// Menu principal: imagem de fundo, logo e qual trecho do cenário aparece (cameraX = coluna da imagem na borda esquerda)
const MENU_P = Object.assign({
  fundo: 'assets/ui/menu-fundo.png',
  logo: 'assets/ui/logo.png',
  cameraX: 258,
}, CONFIG.menuPrincipal || {});
// Modo campanha (CONFIG.campanha): cutscenes, fases e textos das telas de resultado
const CAMPANHA = Object.assign({
  heroi: 'lorranny',        // id (em ELENCO) do personagem do jogador
  fases: [],                // { inimigo: id, arena: id, cpu: { ...ajustes da CPU nesta fase } }
  cutsceneInicial: [],      // cenas: { imagem, foco, zoom, cameraX, falas: [{ quem, texto }] }
  tempoCarta: 2.6,          // segundos do cartão "FASE N" antes da luta
  velocidadeTexto: 45,      // letras por segundo nas cutscenes
  textoDerrota: 'A RADICALIDADE DO MUNDO DEPENDE DE VOCÊ!',
  textoFim: 'A LUTA FINAL CONTRA O VITOR VEM AÍ!',
}, CONFIG.campanha || {});
const campanha = { ativa: false, fase: 0 }; // estado da campanha em andamento
 
function carregarImagem(url) {
  if (imagens[url]) return Promise.resolve(imagens[url]);
  return new Promise((ok, falha) => {
    const img = new Image();
    img.onload = () => { imagens[url] = img; ok(img); };
    img.onerror = () => falha(new Error('Não achei a imagem: ' + url));
    img.src = url;
  });
}
 
async function carregarTudo() {
  const urls = [CONFIG.arena.fundo, MENU_P.fundo, MENU_P.logo, ...ARENAS.map((a) => a.fundo)];
  for (const c of CAMPANHA.cutsceneInicial) if (c.imagem) urls.push(c.imagem);
  for (const e of ELENCO) {
    if (e.bloqueado) continue;
    urls.push(e.retrato);
    for (const folha of Object.values(e.def.folhas)) urls.push(folha.arquivo);
  }
  const tarefas = urls.map(carregarImagem);
  if (document.fonts && document.fonts.load) {
    tarefas.push(
      Promise.race([
        document.fonts.load('20px "Press Start 2P"'),
        new Promise((r) => setTimeout(r, 1500)),
      ]).catch(() => {})
    );
  }
  await Promise.all(tarefas);
}
 
 
