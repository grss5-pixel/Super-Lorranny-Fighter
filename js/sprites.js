/* ==========================================================================
   SPRITES — desenho dos quadros e dos lutadores (com sombra).
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

function desenharQuadro(def, nomeFolha, indiceQuadro, x, yPes, olhandoDireita, achatarY = 1) {
  const folha = def.folhas[nomeFolha];
  const [sx, sy, sw, sh, pivoX] = folha.quadros[indiceQuadro];
  const escala = folha.escala * ESCALA_GERAL;
  const dw = sw * escala;
  const dh = sh * escala * achatarY;
  const deslocPivo = (pivoX - sx) * escala;
 
  ctx.save();
  ctx.translate(Math.round(x), Math.round(yPes));
  if (!olhandoDireita) ctx.scale(-1, 1);
  ctx.drawImage(imagens[folha.arquivo], sx, sy, sw, sh, -deslocPivo, -dh, dw, dh);
  ctx.restore();
}
 
function desenharLutador(l) {
  const yPes = CONFIG.arena.chaoY + l.alturaPulo;
 
  // sombra no chão (encolhe conforme o personagem sobe)
  const altura = -l.alturaPulo;
  const k = Math.max(0.35, 1 - altura / 700);
  ctx.save();
  ctx.globalAlpha = 0.38 * k;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(l.x, CONFIG.arena.chaoY - 4, 170 * k, 16 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
 
  const def = l.def.animacoes[l.anim.nome];
  desenharQuadro(l.def, def.folha, l.quadroAtual, l.x, yPes, l.direita, def.achatarY || 1);
}
 
