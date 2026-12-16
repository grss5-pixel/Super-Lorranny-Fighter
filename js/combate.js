/* ==========================================================================
   COMBATE — colisão entre corpos, acertos, defesa, combos e câmera lenta.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

function sobrepoe(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
 
// Os corpos não podem ficar um por cima do outro: se as caixas se cruzam, eles se afastam.
function resolverCorpos(dt) {
  if (!CONFIG.regras.corposNaoSobrepoem) return;
  if (lorranny.caido || vitor.caido) return; // quem caiu não empurra mais ninguém
  // pulando alto, um passa por cima do outro
  const passar = CONFIG.regras.alturaParaPassar;
  if (-lorranny.alturaPulo > passar || -vitor.alturaPulo > passar) return;
  const ca = lorranny.caixaCorpo;
  const cb = vitor.caixaCorpo;
  const sobraV = Math.min(ca.y + ca.h, cb.y + cb.h) - Math.max(ca.y, cb.y);
  if (sobraV <= 0) return;
  const sobraH = Math.min(ca.x + ca.w, cb.x + cb.w) - Math.max(ca.x, cb.x);
  if (sobraH <= 0) return;
 
  const aEsquerda = ca.x + ca.w / 2 <= cb.x + cb.w / 2;
  const esq = aEsquerda ? lorranny : vitor;
  const dir = aEsquerda ? vitor : lorranny;
  const espacoEsq = esq.x - CONFIG.arena.limiteEsq;
  const espacoDir = CONFIG.arena.limiteDir - dir.x;
 
  // cada um recua metade; se um bater na parede, o outro recua o resto
  let empurraE = sobraH / 2;
  let empurraD = sobraH / 2;
  if (empurraE > espacoEsq) { empurraD += empurraE - espacoEsq; empurraE = espacoEsq; }
  if (empurraD > espacoDir) { empurraE = Math.min(espacoEsq, empurraE + empurraD - espacoDir); empurraD = espacoDir; }
 
  // o afastamento é gradual (evita "teleporte" ao pousar em cima do outro)
  const maxPasso = CONFIG.regras.velAfastar * dt;
  esq.x -= Math.min(empurraE, maxPasso);
  dir.x += Math.min(empurraD, maxPasso);
}
 
// ---- combo ----
const combos = {
  esq: { n: 0, janela: 0, fade: 0, pop: 0 },
  dir: { n: 0, janela: 0, fade: 0, pop: 0 },
};
let paradaT = 0; // "paradinha" ao levar dano
let lentaT = 0;  // segundos reais que ainda faltam de câmera lenta (golpe final)
 
// fator de velocidade do jogo: 1 = normal; baixo durante a câmera lenta, voltando ao normal aos poucos no fim
function escalaDeTempo() {
  if (lentaT <= 0) return 1;
  const L = CONFIG.combate.cameraLenta;
  const k = Math.min(1, lentaT / L.suavizar);
  return L.escala + (1 - L.escala) * (1 - k);
}
 
function registrarCombo(lado) {
  const c = combos[lado];
  const outro = combos[lado === 'esq' ? 'dir' : 'esq'];
  outro.n = 0; outro.janela = 0; outro.fade = 0; // quem levou o golpe perde o combo
  c.n = c.janela > 0 ? c.n + 1 : 1;
  c.janela = CONFIG.combo.janela;
  c.pop = 0.25;
  c.fade = 0;
}
 
function atualizarCombos(dt) {
  for (const c of Object.values(combos)) {
    c.pop = Math.max(0, c.pop - dt);
    if (c.janela > 0) {
      c.janela -= dt;
      if (c.janela <= 0) { c.janela = 0; c.fade = c.n >= CONFIG.combo.minimo ? 0.8 : 0; if (!c.fade) c.n = 0; }
    } else if (c.fade > 0) {
      c.fade -= dt;
      if (c.fade <= 0) { c.fade = 0; c.n = 0; }
    }
  }
}
 
function resolverAcertos() {
  if (fimDeLuta) return; // luta decidida: ninguém mais leva dano
  for (const [atacante, alvo] of [[lorranny, vitor], [vitor, lorranny]]) {
    if (atacante.jaAcertou) continue;
    const caixa = atacante.caixaAtaque;
    if (!caixa) continue;
    if (sobrepoe(caixa, alvo.caixaCorpo)) {
      atacante.jaAcertou = true;
      const dano = CONFIG.combate.dano[atacante.tipoDeGolpe];
      if (alvo.guardaAtiva) {
        // bloqueado: dano reduzido, sem animação de dano e sem contar combo
        alvo.defender(atacante, dano);
        SOM.tocar('defesa');
        ganharEspecial(ladoDe(alvo), dano * CONFIG.defesa.fatorDano * CONFIG.especial.porBloqueio);
        paradaT = CONFIG.defesa.paradaAoDefender;
      } else {
        alvo.levarDano(atacante, dano);
        SOM.tocar((atacante.tipoDeGolpe || 'soco') + 'Acerta');
        ganharEspecial(ladoDe(atacante), dano * CONFIG.especial.porDanoCausado);
        ganharEspecial(ladoDe(alvo), dano * CONFIG.especial.porDanoRecebido); // quem apanha ganha mais
        registrarCombo(atacante === lorranny ? 'esq' : 'dir');
        paradaT = CONFIG.regras.paradaAoAcertar;
      }
      if (alvo.derrotado) {
        alvo.derrotar(atacante);
        SOM.tocar('ko');
        definirFimDeLuta({ vencedor: atacante, perdedor: alvo, tempo: CONFIG.combate.atrasoFimDeLuta });
        lentaT = CONFIG.combate.cameraLenta.duracao; // câmera lenta
        break;
      }
    }
  }
}
 
