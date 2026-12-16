/* ==========================================================================
   RENDER — monta a cena de luta e escolhe qual tela desenhar a cada quadro.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

function desenharMundo(camX) {
  ctx.save();
  ctx.translate(-Math.round(camX), 0);
  ctx.drawImage(imagens[CONFIG.arena.fundo], 0, 0, CONFIG.arena.largura, CONFIG.tela.altura);
  desenharLutador(vitor);
  desenharLutador(lorranny);
  desenharTag(lorranny, 0);
  desenharTag(vitor, 1);
  if (debug) desenharDebugMundo();
  ctx.restore();
}
 
function desenhar() {
  if (telaMenuPrincipal) desenharMenuPrincipal();
  else if (telaCutscene) desenharCutscene();
  else if (telaInter) desenharInter();
  else desenharCena();
  if (fade.v > 0) { // transição (fundo preto)
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade.v)})`;
    ctx.fillRect(0, 0, CONFIG.tela.largura, CONFIG.tela.altura);
  }
}
 
function desenharCena() {
  if (telaSelecao) { desenharSelecao(); return; }
  const VW = CONFIG.tela.largura, VH = CONFIG.tela.altura;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  if (paradaT > 0) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4); // tremidinha na paradinha
  if (cam.divisao < 0.002) {
    desenharMundo(cam.junta);
  } else {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, cam.hw, VH); ctx.clip();
    desenharMundo(cam.e);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(cam.xr0, 0, cam.hw, VH); ctx.clip();
    desenharMundo(cam.d);
    ctx.restore();
    // barra preta no meio, com borda suave
    const m = VW / 2, f = cam.faixa, suave = 22 * cam.divisao;
    ctx.fillStyle = '#000';
    ctx.fillRect(m - f / 2, 0, f, VH);
    for (const lado of [-1, 1]) {
      const x0 = m + lado * f / 2;
      const g = ctx.createLinearGradient(x0, 0, x0 + lado * suave, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lado > 0 ? x0 : x0 - suave, 0, suave, VH);
    }
  }
  ctx.restore();
  desenharHUD();
  if (debug) desenharDebugTexto();
}
 
