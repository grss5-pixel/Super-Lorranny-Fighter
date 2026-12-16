/* ==========================================================================
   HUD — barras de vida/especial, coroas, combo, banners (ROUND/FIGHT/K.O./vitória).
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- HUD ---------- */
const FONTE = '"Press Start 2P", "Courier New", monospace';
 
function poligono(pontos) {
  ctx.beginPath();
  pontos.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
}
 
// alarga a HUD para telas mais largas que 1671px (os pontos do meio se afastam do centro)
function alargar(pontos) {
  const d = (CONFIG.tela.largura - 1671) / 2 - 30;
  return pontos.map(([px, py]) => [px > 400 ? px + d : px, py]);
}
 
function espelhar(pontos) {
  return pontos.map(([px, py]) => [CONFIG.tela.largura - px, py]);
}
 
const COR_VIDA = {
  roxa:    { topo: '#e9a6ff', meio: '#b22bff', base: '#6a0fc9', rastro: '#f1d2ff' },
  amarela: { topo: '#fff4a8', meio: '#ffd21f', base: '#c98600', rastro: '#fffbe0' },
};
 
// Desenha uma camada de vida (roxa ou amarela) dentro do miolo já recortado.
function camadaDeVida(pm, direita, fracao, fracaoRastro, cor) {
  const xMin = Math.min(...pm.map((p) => p[0]));
  const xMax = Math.max(...pm.map((p) => p[0]));
  const larg = xMax - xMin;
  const traco = (f, estilo, y, h) => {
    const w = Math.max(0, Math.min(1, f)) * larg;
    if (w <= 0) return;
    ctx.fillStyle = estilo;
    ctx.fillRect(direita ? xMax - w : xMin, y, w, h);
  };
  traco(fracaoRastro, cor.rastro, 59, 26); // rastro do dano recente
  const grad = ctx.createLinearGradient(0, 59, 0, 84);
  grad.addColorStop(0, cor.topo);
  grad.addColorStop(0.18, cor.meio);
  grad.addColorStop(1, cor.base);
  traco(fracao, grad, 59, 26);
  traco(fracao, 'rgba(255,255,255,0.65)', 60, 3);
}
 
// As duas barras ficam empilhadas: a roxa por cima; esgotada, aparece a amarela por baixo.
function barraDeVida(lado, lutador) {
  const V = CONFIG.combate.vida;
  const contorno = alargar([[158, 53], [740, 53], [766, 71], [740, 90], [158, 90]]);
  const miolo    = alargar([[164, 59], [736, 59], [756, 71], [736, 84], [164, 84]]);
  const sub      = [[310, 93], [446, 93], [436, 106], [322, 106]];
  const direita = lado === 'dir';
  const pc = direita ? espelhar(contorno) : contorno;
  const pm = direita ? espelhar(miolo) : miolo;
  const ps = direita ? espelhar(sub) : sub;
 
  ctx.save();
  ctx.shadowColor = '#b04bff';
  ctx.shadowBlur = 14;
  poligono(pc);
  ctx.fillStyle = '#12062e';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c15cff';
  ctx.stroke();
  ctx.restore();
 
  ctx.save();
  poligono(pm);
  ctx.clip();
  // 2ª barra (amarela) por baixo; só aparece quando a roxa esvazia
  camadaDeVida(pm, direita, lutador.barra2 / V.barra2, lutador.rastro2 / V.barra2, COR_VIDA.amarela);
  // 1ª barra (roxa) por cima — apaga a amarela enquanto estiver cheia
  if (lutador.rastro1 > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    camadaDeVida(pm, direita, lutador.barra1 / V.barra1, lutador.rastro1 / V.barra1, COR_VIDA.roxa);
    ctx.restore();
  }
  ctx.restore();
 
  poligono(ps);
  ctx.fillStyle = '#240a5c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#9a3dff';
  ctx.stroke();
 
  // marcadores das 2 barras: ◆ roxo (1ª) e ◆ amarelo (2ª), apagam quando a barra esgota
  const L = CONFIG.tela.largura;
  const marcas = [[352, lutador.barra1 > 0, '#c15cff'], [404, lutador.barra2 > 0, '#ffd21f']];
  for (const [mx, ativa, cor] of marcas) {
    const x = direita ? L - mx : mx;
    ctx.save();
    ctx.translate(x, 99.5);
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(8, 0); ctx.lineTo(0, 7); ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fillStyle = ativa ? cor : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.restore();
  }
}
 
function coroa(cx, cy, cor, cheia) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-15, 10);
  ctx.lineTo(-15, -6);
  ctx.lineTo(-7, 2);
  ctx.lineTo(0, -11);
  ctx.lineTo(7, 2);
  ctx.lineTo(15, -6);
  ctx.lineTo(15, 10);
  ctx.closePath();
  ctx.fillStyle = cheia || 'rgba(30,8,70,0.85)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = cor;
  ctx.stroke();
  ctx.restore();
}
 
// coroas = vidas da partida: douradas enquanto ficam; a que acaba de cair se solta e some
function desenharCoroas(L) {
  for (const lado of ['esq', 'dir']) {
    for (let i = 0; i < PARTIDA.coroas; i++) {
      const cx = lado === 'esq' ? 176 + i * 41 : L - 176 - i * 41;
      if (i < partida.coroas[lado]) {
        coroa(cx, 118, '#ffd24a', 'rgba(255,196,60,0.55)');
      } else {
        coroa(cx, 118, '#5b4590');
        if (partida.perdaI[lado] === i && partida.perdaT[lado] > 0) {
          const t = partida.perdaT[lado], k = 1 - t; // k: 0 → 1
          ctx.save();
          ctx.globalAlpha = t;
          ctx.translate(cx, 118 + k * k * 60);
          ctx.rotate((lado === 'esq' ? -1 : 1) * k * 0.9);
          ctx.scale(1 + k * 0.5, 1 + k * 0.5);
          coroa(0, 0, '#ffd24a', 'rgba(255,196,60,0.55)');
          ctx.restore();
        }
      }
    }
  }
}
 
function barraEspecial(lado, proporcao) {
  const L = CONFIG.tela.largura;
  const W = 430, H = 30;
  const y0 = CONFIG.tela.altura - 62;
  const direita = lado === 'dir';
  ctx.save();
  if (direita) { ctx.translate(L, 0); ctx.scale(-1, 1); } // espelha: o desenho abaixo é o do lado esquerdo
  const contorno = [[24, y0 + H], [40, y0], [24 + W, y0], [10 + W, y0 + H]];
 
  ctx.save();
  ctx.shadowColor = '#9a3dff';
  ctx.shadowBlur = 10;
  poligono(contorno);
  ctx.fillStyle = '#1b0652';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#b04bff';
  ctx.stroke();
  ctx.restore();
 
  ctx.save();
  poligono(contorno);
  ctx.clip();
  ctx.fillStyle = '#ff5ad2';
  // preenche de ponta a ponta (a forma inclinada recorta as pontas); a borda cobre o resto
  ctx.fillRect(24, y0, W * Math.max(0, Math.min(1, proporcao)), H);
  ctx.restore();
  ctx.restore();
 
  ctx.save();
  ctx.font = `13px ${FONTE}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5d9ff';
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 6;
  if (direita) { ctx.textAlign = 'right'; ctx.fillText('ESPECIAL', L - 52, y0 + H / 2 + 1); }
  else { ctx.textAlign = 'left'; ctx.fillText('ESPECIAL', 52, y0 + H / 2 + 1); }
  ctx.restore();
}
 
function desenharCombo(lado) {
  const c = combos[lado];
  if (c.n < CONFIG.combo.minimo) return;
  const L = CONFIG.tela.largura;
  const direita = lado === 'dir';
  const alfa = c.fade > 0 ? Math.min(1, c.fade / 0.4) : 1;
  const pop = 1 + (c.pop / 0.25) * 0.35;
  const x = direita ? L - 28 : 28;
  const y = 250;
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.translate(x, y);
  ctx.textAlign = direita ? 'right' : 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#12062e';
  ctx.shadowColor = '#ff5ad2';
  ctx.shadowBlur = 14;
  ctx.save();
  ctx.scale(pop, pop);
  ctx.font = `64px ${FONTE}`;
  ctx.strokeText(String(c.n), 0, 0);
  ctx.fillStyle = c.n >= 5 ? '#ffd24a' : '#fff';
  ctx.fillText(String(c.n), 0, 0);
  ctx.restore();
  ctx.font = `22px ${FONTE}`;
  ctx.strokeText(c.n === 1 ? 'HIT' : 'HITS', 0, 34);
  ctx.fillStyle = '#ff9be6';
  ctx.fillText('HITS', 0, 34);
  ctx.restore();
}
 
function desenharHUD() {
  const L = CONFIG.tela.largura;
 
  barraDeVida('esq', lorranny);
  barraDeVida('dir', vitor);
 
  ctx.save();
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 12;
  const R = 124;
  ctx.drawImage(imagens[CONFIG.hud.retratoEsq], 14, 12, R, R);
  ctx.drawImage(imagens[CONFIG.hud.retratoDir], L - 14 - R, 12, R, R);
  ctx.restore();
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c15cff';
  ctx.strokeRect(14, 12, R, R);
  ctx.strokeRect(L - 14 - R, 12, R, R);
  ctx.restore();
 
  ctx.save();
  ctx.font = `22px ${FONTE}`;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#12062e';
  ctx.fillStyle = '#f5e6ff';
  ctx.textAlign = 'left';
  ctx.strokeText(CONFIG.hud.nomeEsq, 156, 44);
  ctx.fillText(CONFIG.hud.nomeEsq, 156, 44);
  ctx.textAlign = 'right';
  ctx.strokeText(CONFIG.hud.nomeDir, L - 156, 44);
  ctx.fillText(CONFIG.hud.nomeDir, L - 156, 44);
  ctx.restore();
 
  desenharCoroas(L);
 
  if (mostrarTags) { // os dois lutadores são iguais: marca quem é quem
    for (let p = 0; p < 2; p++) {
      const x = p === 0 ? 14 : L - 14 - 46;
      ctx.fillStyle = COR_P[p];
      ctx.fillRect(x, 12, 46, 24);
      textoSel(rotuloJogador(p), x + 23, 25, 12, '#12062e', 'center', 'rgba(0,0,0,0)');
    }
  }
 
  const cx = L / 2, cy = 78;
  const hex = [[cx - 78, cy], [cx - 45, cy - 48], [cx + 45, cy - 48], [cx + 78, cy], [cx + 45, cy + 50], [cx - 45, cy + 50]];
  ctx.save();
  ctx.shadowColor = '#c15cff';
  ctx.shadowBlur = 18;
  poligono(hex);
  ctx.fillStyle = '#12062e';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#b04bff';
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.font = `58px ${FONTE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = '#d58cff';
  ctx.shadowBlur = 14;
  ctx.fillText(Math.ceil(hud.tempo), cx, cy);
  ctx.restore();
 
  ctx.save();
  ctx.font = `11px ${FONTE}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9b3ff';
  ctx.fillText(rotuloModo(), cx, cy + 76);
  ctx.restore();
 
  barraEspecial('esq', hud.especialEsq);
  barraEspecial('dir', hud.especialDir);
  desenharCombo('esq');
  desenharCombo('dir');
  if (fimDeLuta) {
    if (fimDeLuta.partida && fimDeLuta.tempo < PARTIDA.tempoVitoria) desenharVitoria();
    else desenharKO();
  } else if (introT > 0) desenharIntro();
}
 
// banner "ROUND N" → "FIGHT!"
function desenharIntro() {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  const tFight = PARTIDA.tempoFight;
  const fight = introT <= tFight;
  const ult = partida.coroas.esq === 1 && partida.coroas.dir === 1;
  const txt = fight ? 'FIGHT!' : (ult ? 'ROUND FINAL' : 'ROUND ' + partida.rodada);
  const dur = fight ? tFight : PARTIDA.tempoRound;
  const dec = fight ? tFight - introT : PARTIDA.tempoRound - (introT - tFight); // tempo desde que o texto surgiu
  const pop = 1 + Math.max(0, 1 - dec * 6) * 1.2;
  const saida = Math.min(1, (dur - dec) * 5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, saida);
  ctx.translate(VW / 2, VH / 2 - 40);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${fight ? 96 : 66}px ${FONTE}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#12062e';
  ctx.shadowColor = fight ? '#ff5ad2' : '#c15cff';
  ctx.shadowBlur = 24;
  ctx.strokeText(txt, 0, 0);
  ctx.fillStyle = fight ? '#ffd24a' : '#f5e6ff';
  ctx.fillText(txt, 0, 0);
  ctx.restore();
}
 
// tela de vitória da partida
function desenharVitoria() {
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  const dec = PARTIDA.tempoVitoria - fimDeLuta.tempo;
  const esq = fimDeLuta.partida.vencedor === lorranny;
  const nome = esq ? CONFIG.hud.nomeEsq : CONFIG.hud.nomeDir;
  ctx.save();
  ctx.fillStyle = `rgba(8,2,22,${0.65 * Math.min(1, dec * 3)})`;
  ctx.fillRect(0, 0, VW, VH);
  const pop = 1 + Math.max(0, 1 - dec * 4) * 1.0;
  ctx.globalAlpha = Math.min(1, dec * 4);
  ctx.shadowColor = '#ff5ad2';
  ctx.shadowBlur = 28;
  textoSel(nome, VW / 2, VH / 2 - 50, 44 * pop, '#f5e6ff');
  textoSel('VENCEU!', VW / 2, VH / 2 + 30, 66 * pop, '#ffd24a');
  ctx.restore();
}
 
// etiqueta sobre a cabeça do lutador (P1 / P2)
function desenharTag(l, p) {
  if (!mostrarTags || l.caido) return;
  const cx = l.x, y = l.caixaCorpo.y - 40 + Math.sin(performance.now() / 220) * 3;
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = COR_P[p];
  ctx.shadowColor = COR_P[p];
  ctx.shadowBlur = 12;
  ctx.fillRect(-27, -13, 54, 26);
  ctx.beginPath(); ctx.moveTo(-8, 13); ctx.lineTo(8, 13); ctx.lineTo(0, 24); ctx.closePath(); ctx.fill();
  ctx.restore();
  textoSel(rotuloJogador(p), cx, y, 14, '#12062e', 'center', 'rgba(0,0,0,0)');
}
function rotuloModo() {
  if (campanha.ativa) return 'CAMPANHA - FASE ' + (campanha.fase + 1) + '/' + CAMPANHA.fases.length;
  return modo === 'cpu' ? '1P vs CPU' : '2 JOGADORES';
}
function rotuloJogador(p) { return modo === 'cpu' && p === 1 ? 'CPU' : 'P' + (p + 1); }
 
function desenharKO() {
  ctx.save();
  ctx.translate(CONFIG.tela.largura / 2, CONFIG.tela.altura / 2 - 40);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `110px ${FONTE}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#12062e';
  ctx.shadowColor = '#ff5ad2';
  ctx.shadowBlur = 24;
  ctx.strokeText('K.O.', 0, 0);
  ctx.fillStyle = '#ffd24a';
  ctx.fillText('K.O.', 0, 0);
  ctx.restore();
}
 
