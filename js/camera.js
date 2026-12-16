/* ==========================================================================
   CÂMERA — câmera única e tela dividida.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

/* ---------- Câmera ---------- */
const cam = { junta: 0, e: 0, d: 0, divisao: 0, alvoDiv: 0, iniciada: false };
 
function atualizarCamera(dt) {
  const C = CONFIG.camera, VW = CONFIG.tela.largura, W = CONFIG.arena.largura;
  const xe = Math.min(lorranny.x, vitor.x), xd = Math.max(lorranny.x, vitor.x);
  const dist = xd - xe;
  const dMax = VW - 2 * C.margemDivisao;
  if (dist > dMax) cam.alvoDiv = 1;
  else if (dist < dMax - C.histerese) cam.alvoDiv = 0;
 
  const alvoJunta = Math.max(0, Math.min(W - VW, (xe + xd) / 2 - VW / 2));
  const kc = cam.iniciada ? 1 - Math.exp(-C.suavidade * dt) : 1;
  cam.junta += (alvoJunta - cam.junta) * kc;
 
  const passo = C.velDivisao * dt;
  cam.divisao += Math.max(-passo, Math.min(passo, cam.alvoDiv - cam.divisao));
 
  // cada metade da tela dividida segue um lutador (no meio da transição se mistura com a câmera única)
  const s = cam.divisao;
  const faixa = C.faixaPreta * s;
  const hw = (VW - faixa) / 2;
  const xr0 = VW - hw;
  const alvoE = Math.max(0, Math.min(W - hw, xe - hw / 2));
  const alvoD = Math.max(-xr0, Math.min(W - VW, xd - xr0 - hw / 2));
  cam.e = cam.junta + (alvoE - cam.junta) * s;
  cam.d = cam.junta + (alvoD - cam.junta) * s;
  cam.hw = hw; cam.xr0 = xr0; cam.faixa = faixa;
  cam.iniciada = true;
}
 
