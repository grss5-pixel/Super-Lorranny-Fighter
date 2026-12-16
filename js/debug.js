/* ==========================================================================
   DEBUG (F1) — caixas de colisão e painel de informações.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- Debug (F1) ---------- */
function retangulo(c, cor) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = 2;
  ctx.strokeRect(Math.round(c.x), Math.round(c.y), c.w, c.h);
}
 
function desenharDebugDe(l, nome) {
  const def = l.def.animacoes[l.anim.nome];
  const folha = l.def.folhas[def.folha];
  const yPes = CONFIG.arena.chaoY + l.alturaPulo;
 
  const [sx, sy, sw, sh, pivoX] = folha.quadros[l.quadroAtual];
  const esc = folha.escala * ESCALA_GERAL;
  const dw = sw * esc, dh = sh * esc * (def.achatarY || 1);
  const desl = (pivoX - sx) * esc;
  const esqX = l.direita ? l.x - desl : l.x + desl - dw;
  retangulo({ x: esqX, y: yPes - dh, w: dw, h: dh }, 'rgba(255,255,0,0.9)');
 
  ctx.strokeStyle = '#00ff88';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(l.x, yPes - dh - 10); ctx.lineTo(l.x, yPes + 10);
  ctx.moveTo(l.x - 14, yPes); ctx.lineTo(l.x + 14, yPes);
  ctx.stroke();
 
  retangulo(l.caixaCorpo, 'rgba(80,160,255,0.95)');
  const atq = l.caixaAtaque;
  if (atq) {
    ctx.fillStyle = 'rgba(255,40,60,0.35)';
    ctx.fillRect(atq.x, atq.y, atq.w, atq.h);
    retangulo(atq, '#ff3040');
  }
 
  return null;
}
 
function textoDebugDe(l, nome) {
  const def = l.def.animacoes[l.anim.nome];
  const folha = l.def.folhas[def.folha];
  return [
    `${nome}: ${l.estado}${def.provisorio ? ' (provisória)' : ''}`,
    `  quadro ${l.quadroAtual + 1}/${folha.quadros.length} · x ${l.x.toFixed(0)} · altura ${(-l.alturaPulo).toFixed(0)}`,
    `  ${l.direita ? 'olhando p/ direita' : 'olhando p/ esquerda'} · ataques no ar ${l.ataquesNoAr}`,
  ];
}
 
function desenharDebugMundo() {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.arena.chaoY); ctx.lineTo(CONFIG.arena.largura, CONFIG.arena.chaoY);
  ctx.stroke();
  ctx.setLineDash([]);
  desenharDebugDe(lorranny, 'P1');
  desenharDebugDe(vitor, 'P2');
}
 
function desenharDebugTexto() {
  const linhas = [
    'DEBUG (F1)  ·  ' + (modo === 'cpu' ? '1P vs CPU' : '2 jogadores'),
    ...textoDebugDe(lorranny, 'P1 ' + CONFIG.hud.nomeEsq),
    ...textoDebugDe(vitor, 'P2 ' + CONFIG.hud.nomeDir),
    `camera ${cam.junta.toFixed(0)} · divisao ${cam.divisao.toFixed(2)} · fps ${fpsMedido.toFixed(0)}`,
  ];
  ctx.save();
  ctx.font = `10px ${FONTE}`;
  ctx.textBaseline = 'top';
  const altura = linhas.length * 17 + 14;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(10, 300, 640, altura);
  ctx.fillStyle = '#9dffcc';
  linhas.forEach((t, i) => ctx.fillText(t, 20, 308 + i * 17));
  ctx.restore();
}
 
