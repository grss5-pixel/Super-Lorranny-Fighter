/* ==========================================================================
   ENTRADA — teclado, mapas de teclas, rodapé de controles e menu de pausa.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */
 
'use strict';
 
const ACOES = ['esq', 'dir', 'cima', 'baixo', 'soco', 'chute', 'especial'];
const JOGADORES = ['p1', 'p2'];
 
const teclas = {};
const pendentes = {};
for (const j of JOGADORES) {
  teclas[j] = Object.fromEntries(ACOES.map((a) => [a, false]));
  pendentes[j] = { soco: false, chute: false, cima: false }; // "apertou agora" (1 frame)
}
 
let debug = false;
let menuAberto = false;
let modo = '2p';         // '2p' | 'cpu'
let focoMenu = 0;
 
function bateTecla(b, e) {
  if (!b) return false;
  return (b.code !== undefined && e.code === b.code) || (b.key !== undefined && e.key === b.key);
}
 
// Mapa de teclas ativo. No modo 1 jogador, o P1 usa o estilo antigo (setas + A/S) e o P2 é o computador.
function mapa(j) {
  if (modo === 'cpu') return j === 'p1' ? CONFIG.controlesSolo.p1 : null;
  return CONFIG.controles[j];
}
 
function acharAcao(e) {
  for (const j of JOGADORES) {
    const m = mapa(j);
    if (!m) continue;
    for (const a of ACOES) {
      if (bateTecla(m[a], e)) return [j, a];
    }
  }
  return null;
}
 
function soltarTudo() {
  for (const j of JOGADORES) {
    for (const a of ACOES) teclas[j][a] = false;
    pendentes[j].soco = false;
    pendentes[j].chute = false;
    pendentes[j].cima = false;
  }
}
 
window.addEventListener('keydown', (e) => {
  SOM.desbloquear();
  if (capturando) { e.preventDefault(); if (!e.repeat) capturarTecla(e); return; } // remapeando uma tecla
  if (e.code === 'Escape') {
    e.preventDefault();
    if (telaMenuPrincipal || e.repeat) return;
    if (telaCutscene) { pularCutscene(); return; }  // cutscene: Esc pula
    if (telaInter) { interTecla(e); return; }       // telas da campanha: Esc volta ao menu principal
    if (menuAberto) {              // na pausa: Esc volta ao menu principal
      fecharMenu();
      fadeOut(abrirMenuPrincipal);
      return;
    }
    if (telaSelecao) {             // na seleção de personagem ou arena: Esc volta ao menu principal
      if (sel.vsT === null) fadeOut(abrirMenuPrincipal);
      return;
    }
    abrirMenu();                   // durante a luta: Esc abre a pausa
    return;
  }
  if (menuAberto) {
    // com o menu aberto, as setas e W/S só navegam; Enter/Espaço clicam no botão focado
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code) && !e.repeat) {
      e.preventDefault();
      focar(focoMenu + (e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 1));
    } else if (e.code === 'Escape') {
      e.preventDefault();
      fecharMenu();
    }
    return;
  }
  if (e.code === 'F1') { e.preventDefault(); debug = !debug; return; }
  if (e.code === 'F3') { e.preventDefault(); if (!e.repeat) { opcoes.efeitoTV = !opcoes.efeitoTV; aplicarVisual(); salvarOpcoes(); } return; }
  if (telaMenuPrincipal) { menuPrincipalTecla(e); return; }
  if (telaCutscene) { cutsceneTecla(e); return; }
  if (telaInter) { interTecla(e); return; }
  if (telaSelecao) { selecaoTecla(e); return; } // na seleção de personagens as teclas só movem/confirmam
 
  const b = acharAcao(e);
  if (!b) return;
  e.preventDefault();
  const [j, a] = b;
  if (!e.repeat && (a === 'soco' || a === 'chute' || a === 'cima')) pendentes[j][a] = true;
  teclas[j][a] = true;
});
 
window.addEventListener('keyup', (e) => {
  // solta a tecla em qualquer um dos mapas (normal e solo)
  for (const j of JOGADORES) {
    for (const m of [CONFIG.controles[j], (CONFIG.controlesSolo || {})[j]]) {
      if (!m) continue;
      for (const a of ACOES) {
        if (bateTecla(m[a], e)) teclas[j][a] = false;
      }
    }
  }
});
 
window.addEventListener('blur', soltarTudo);
 
function lerEntrada(j) {
  const t = teclas[j];
  return {
    esq: t.esq, dir: t.dir, cima: t.cima, baixo: t.baixo,
    socoApertado: pendentes[j].soco, chuteApertado: pendentes[j].chute,
    cimaApertado: pendentes[j].cima,
  };
}
 
function limparPendentes() {
  for (const j of JOGADORES) { pendentes[j].soco = false; pendentes[j].chute = false; pendentes[j].cima = false; }
}
 
/* ---------- menu de pausa (F2) ---------- */
let avisoMenu = ''; // ex.: quem venceu a luta
function botoesVisiveis() { return menuBotoes.filter((b) => b.style.display !== 'none'); }
 
function atualizarMenu() {
  menuModo.textContent = (avisoMenu ? avisoMenu + '\n' : '') + (campanha.ativa
    ? 'modo atual: CAMPANHA - FASE ' + (campanha.fase + 1) + '/' + CAMPANHA.fases.length
    : modo === 'cpu'
      ? 'modo atual: 1 JOGADOR (P1) vs COMPUTADOR (P2)'
      : 'modo atual: 2 JOGADORES');
  const escondidos = campanha.ativa ? ['2p', 'cpu', 'selecao'] : [];
  menuBotoes.forEach((b) => {
    b.style.display = escondidos.includes(b.dataset.acao) ? 'none' : '';
    b.setAttribute('aria-current', String(
      !campanha.ativa && ((b.dataset.acao === '2p' && modo === '2p') || (b.dataset.acao === 'cpu' && modo === 'cpu'))
    ));
  });
}
 
function linhasControles(titulo, itens) {
  return `<b>${titulo}</b>` + itens.map(([t, r]) => `<div><span class="teclas">${t.map((k) => `<kbd>${k}</kbd>`).join('')}</span> ${r}</div>`).join('');
}
 
const NOMES_TECLA = {
  ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'ESPAÇO', Comma: ',', Period: '.', Semicolon: ';',
  Slash: '/', Backslash: '\\', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`',
  ShiftLeft: 'SHIFT E', ShiftRight: 'SHIFT D', ControlLeft: 'CTRL E', ControlRight: 'CTRL D', AltLeft: 'ALT E', AltRight: 'ALT D',
  Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSP', NumpadEnter: 'NUM ENTER', IntlBackslash: '\\',
};
function rotuloTecla(b) {
  if (!b) return '—';
  if (b.code) {
    if (NOMES_TECLA[b.code]) return NOMES_TECLA[b.code];
    if (/^Key[A-Z]$/.test(b.code)) return b.code.slice(3);
    if (/^Digit\d$/.test(b.code)) return b.code.slice(5);
    if (/^Numpad/.test(b.code)) return 'NUM ' + b.code.slice(6).toUpperCase();
    return b.code.toUpperCase();
  }
  return String(b.key).toUpperCase();
}
 
function painelJogador(titulo, m) {
  const r = (a) => rotuloTecla(m[a]);
  const linhas = [[[r('esq'), r('dir')], 'andar'], [[r('cima')], 'pular'], [[r('baixo')], 'agachar'], [[r('soco')], 'socar'], [[r('chute')], 'chutar'], [[r('especial')], 'especial']];
  return linhasControles(titulo, linhas);
}
 
function atualizarRodape() {
  if (modo === 'cpu') {
    ctrlP1.innerHTML = painelJogador('P1 ' + CONFIG.hud.nomeEsq, CONFIG.controlesSolo.p1);
    ctrlP2.innerHTML = '<b>P2 ' + CONFIG.hud.nomeDir + '</b><div>controlado pelo computador</div><div>' + DIF.niveis[opcoes.dificuldade].nome.toLowerCase() + '</div>';
  } else {
    ctrlP1.innerHTML = painelJogador('P1 ' + CONFIG.hud.nomeEsq, CONFIG.controles.p1);
    ctrlP2.innerHTML = painelJogador('P2 ' + CONFIG.hud.nomeDir, CONFIG.controles.p2);
  }
}
 
function focar(i) {
  const bs = botoesVisiveis();
  focoMenu = (i + bs.length) % bs.length;
  bs[focoMenu].focus();
}
 
let menuTimer = null;
function abrirMenu(aviso = '') {
  avisoMenu = aviso;
  menuAberto = true;
  SOM.pausa(true); SOM.tocar('pausa');
  soltarTudo();
  atualizarMenu();
  clearTimeout(menuTimer);
  menuEl.classList.remove('saindo');
  menuEl.classList.remove('oculto'); // o CSS (menu-entrar) anima a entrada
  const iContinuar = botoesVisiveis().findIndex((b) => b.dataset.acao === 'continuar');
  focar(campanha.ativa ? Math.max(0, iContinuar) : (modo === 'cpu' ? 1 : 0));
}
 
function fecharMenu() {
  avisoMenu = '';
  menuAberto = false;
  SOM.pausa(false);
  canvas.focus();
  if (menuEl.classList.contains('oculto')) return;
  menuEl.classList.add('saindo'); // anima a saída e só então esconde
  clearTimeout(menuTimer);
  menuTimer = setTimeout(() => { menuEl.classList.add('oculto'); menuEl.classList.remove('saindo'); }, 170);
}
 
function acaoMenu(acao) {
  if (acao === '2p' || acao === 'cpu') {
    definirModo(acao);
  } else if (acao === 'principal') {
    fecharMenu();
    fadeOut(abrirMenuPrincipal); // mesma transição do Esc
  } else if (acao === 'selecao') {
    fecharMenu();
    abrirSelecao();
  } else {
    fecharMenu();
  }
}
 
function definirModo(m) {
  campanha.ativa = false;
  modo = m;
  atualizarRodape();
  novaPartida();
  if (telaSelecao) abrirSelecao(); // trocou o modo na seleção: recomeça a escolha
  fecharMenu();
}
 
// garante o botão "Menu principal" na pausa (copia o visual de um botão que já existe)
if (menuBotoes.length && !menuBotoes.some((b) => b.dataset.acao === 'principal')) {
  const ultimo = menuBotoes[menuBotoes.length - 1];
  const sair = ultimo.cloneNode(false);
  sair.removeAttribute('id');
  sair.dataset.acao = 'principal';
  sair.textContent = 'MENU PRINCIPAL';
  ultimo.after(sair);
  menuBotoes.push(sair);
}
 
menuBotoes.forEach((b) => b.addEventListener('click', () => acaoMenu(b.dataset.acao)));
 
 