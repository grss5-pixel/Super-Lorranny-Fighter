/* ==========================================================================
   MAIN — inicialização, loop principal e arranque do jogo (carrega por último).
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

carregarOpcoes();
aplicarVisual();
SOM.precarregar();
window.addEventListener('pointerdown', () => SOM.desbloquear());

function iniciarLoop() {
  let anterior = performance.now();
  function quadro(agora) {
    let dt = (agora - anterior) / 1000;
    anterior = agora;
    if (dt > 0) fpsMedido = fpsMedido * 0.92 + (1 / dt) * 0.08;
    dt = Math.min(dt, 0.05); // evita saltos se a aba ficar em segundo plano
 
    atualizarFade(dt);
    SOM.atualizar(dt);
    if (telaMenuPrincipal) {
      atualizarMenuPrincipal(dt);
    } else if (telaCutscene) {
      atualizarCutscene(dt);
    } else if (telaInter) {
      atualizarInter(dt);
    } else if (telaSelecao) {
      if (!menuAberto) atualizarSelecao(dt);
    } else if (!menuAberto && paradaT > 0) {
      paradaT -= dt; // jogo congelado (hit-stop); os apertos de tecla ficam guardados
    } else if (!menuAberto) {
      const dtJogo = dt * escalaDeTempo(); // tempo do jogo (mais curto na câmera lenta)
      if (lentaT > 0) lentaT -= dt;        // a câmera lenta dura em tempo real
      const parado = { esq: false, dir: false, cima: false, baixo: false, socoApertado: false, chuteApertado: false, cimaApertado: false };
      const introAntes = introT;
      if (introT > 0) introT = Math.max(0, introT - dt);
      if (!somRoundTocado && introAntes > 0) { somRoundTocado = true; SOM.tocar('round'); }
      if (introAntes > PARTIDA.tempoFight && introT <= PARTIDA.tempoFight) SOM.tocar('fight');
      const travado = fimDeLuta || introT > 0; // fim de round ou banner de início: ninguém se mexe
      const entradaP1 = travado ? parado : lerEntrada('p1');
      const entradaP2 = travado ? parado : (modo === 'cpu' ? cpu.decidir(vitor, lorranny, dtJogo) : lerEntrada('p2'));
      lorranny.atualizar(dtJogo, entradaP1);
      vitor.atualizar(dtJogo, entradaP2);
      resolverCorpos(dtJogo);
      resolverAcertos();
      atualizarCombos(dtJogo);
      limparPendentes();
      lorranny.atualizarRastro(dtJogo);
      vitor.atualizarRastro(dtJogo);
 
// Contagem regressiva e decisão por tempo
      if (!fimDeLuta && introT <= 0) {
      hud.tempo = Math.max(0, hud.tempo - dt);
 
      if (hud.tempo <= 0) {
      decidirVencedorPorTempo();
    } 
}
 
if (fimDeLuta && (fimDeLuta.tempo -= dt) <= 0) {
fimDaLuta();
}
    }
    for (const l of ['esq', 'dir']) partida.perdaT[l] = Math.max(0, partida.perdaT[l] - dt * 1.3);
    if (menuAberto) limparPendentes();
    if (!telaSelecao && !telaMenuPrincipal && !telaCutscene && !telaInter) atualizarCamera(dt);
 
    desenhar();
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}
 
carregarTudo()
  .then(() => {
    const livres = indicesLivres();
    sel.cur = [livres[0], livres[1] !== undefined ? livres[1] : livres[0]];
    lorranny = new Lutador(ELENCO[sel.cur[0]].def, CONFIG.arena.inicioEsq, true);
    vitor = new Lutador(ELENCO[sel.cur[1]].def, CONFIG.arena.inicioDir, false);
    lorranny.oponente = vitor;
    vitor.oponente = lorranny;
    avisoCarregando.classList.add('oculto');
    canvas.focus();
    atualizarMenu();
    abrirMenuPrincipal(); // o jogo começa no menu principal
    iniciarLoop();
    window.__jogo = {
      get lorranny() { return lorranny; }, get vitor() { return vitor; },
      teclas, pendentes, cpu, hud, CONFIG, combos, cam, sel, abrirSelecao, abrirMenuPrincipal, menuP, fade, partida, arenaSel,
      get telaArena() { return telaArena; }, get telaMenuPrincipal() { return telaMenuPrincipal; }, get introT() { return introT; }, get fimDeLuta() { return fimDeLuta; },
      get mostrarTags() { return mostrarTags; }, get arenaFinal() { return arenaFinal; },
      energiaEspecial, ganharEspecial, especialCheio, gastarEspecial,
      get telaSelecao() { return telaSelecao; },
      campanha, CAMPANHA, iniciarCampanha, cena, get telaCutscene() { return telaCutscene; }, get telaInter() { return telaInter; },
      get paradaT() { return paradaT; },
      get modo() { return modo; },
      definirModo, abrirMenu, fecharMenu, get menuAberto() { return menuAberto; },
      opcoes, SOM, cfgCpu, ciclarDificuldade, paginaMenu, irPagina, aplicarVisual, get capturando() { return capturando; },
    };
  })
  .catch((erro) => {
    avisoCarregando.classList.add('erro');
    avisoCarregando.textContent = erro.message +
      ' — confira se a pasta "assets" está ao lado do index.html.';
    console.error(erro);
  });
