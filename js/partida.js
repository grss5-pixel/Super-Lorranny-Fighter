/* ==========================================================================
   PARTIDA — HUD/estado, barra de especial, coroas, fim de round/partida.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

const hud = {
  especialEsq: 0, especialDir: 0,
  roundsEsq: 0, roundsDir: 0,
  tempo: CONFIG.hud.tempo,
};
 
/* ---------- barra de especial (base) ----------
   Cada lado ('esq' = P1, 'dir' = P2) tem uma energia de 0 a CONFIG.especial.max, mostrada em hud.especialEsq/Dir (0 a 1).
   Para criar o golpe especial no futuro, use:
     especialCheio(lado)          → true quando a barra está cheia
     gastarEspecial(lado, custo)  → tira energia (sem custo = esvazia tudo) e devolve true se tinha o bastante */
const energiaEspecial = { esq: 0, dir: 0 };
 
function atualizarBarraEspecial() {
  hud.especialEsq = energiaEspecial.esq / CONFIG.especial.max;
  hud.especialDir = energiaEspecial.dir / CONFIG.especial.max;
}
function ganharEspecial(lado, qtd) {
  energiaEspecial[lado] = Math.max(0, Math.min(CONFIG.especial.max, energiaEspecial[lado] + qtd));
  atualizarBarraEspecial();
}
function especialCheio(lado) { return energiaEspecial[lado] >= CONFIG.especial.max; }
function gastarEspecial(lado, custo = CONFIG.especial.max) {
  if (energiaEspecial[lado] < custo) return false;
  energiaEspecial[lado] -= custo;
  atualizarBarraEspecial();
  return true;
}
function ladoDe(l) { return l === lorranny ? 'esq' : 'dir'; }
 
let lorranny, vitor;
let fimDeLuta = null; // { vencedor, perdedor, tempo } quando alguém ficou sem as 2 barras
let fpsMedido = 60;
 
/* ---------- Partida: melhor de 3 com coroas ----------
   Cada lutador começa com PARTIDA.coroas coroas. Quem perde um round perde uma coroa;
   quem ficar sem coroas primeiro perde a partida. (coroas: 2 em CONFIG.partida = "melhor de 3" de verdade) */
const partida = { coroas: { esq: 3, dir: 3 }, rodada: 1, perdaT: { esq: 0, dir: 0 }, perdaI: { esq: -1, dir: -1 } };
let somRoundTocado = false; // o som de "ROUND N" desta rodada já tocou?
let introT = 0;            // tempo restante do banner "ROUND N / FIGHT!" (a luta fica parada)
let mostrarTags = false;   // tags P1/P2 sobre os lutadores (quando os dois são o mesmo personagem)
 
function novaPartida() {
  partida.coroas.esq = PARTIDA.coroas; partida.coroas.dir = PARTIDA.coroas;
  partida.rodada = 1;
  partida.perdaT.esq = 0; partida.perdaT.dir = 0;
  reiniciarLuta();
}
 
// chamada quando um round termina (KO, tempo ou empate): tira a coroa de quem perdeu
function definirFimDeLuta(f) {
  fimDeLuta = f;
  let perdem = f.empate ? ['esq', 'dir'] : [ladoDe(f.perdedor)];
  if (f.empate && perdem.every((l) => partida.coroas[l] <= 1)) perdem = []; // os dois seriam eliminados: repete o round
  for (const l of perdem) {
    partida.coroas[l] = Math.max(0, partida.coroas[l] - 1);
    partida.perdaI[l] = partida.coroas[l]; // posição da coroa que acabou de cair
    partida.perdaT[l] = 1;
  }
  const eliminado = perdem.find((l) => partida.coroas[l] <= 0);
  if (eliminado) {
    f.partida = { vencedor: eliminado === 'esq' ? vitor : lorranny };
    f.tempo += PARTIDA.tempoVitoria; // depois do "K.O." mostra a tela de vitória
  }
}
 
function decidirVencedorPorTempo() {
  if (fimDeLuta) return;
  const atraso = CONFIG.combate.atrasoFimDeLuta;
  if (lorranny.vidaTotal > vitor.vidaTotal) definirFimDeLuta({ vencedor: lorranny, perdedor: vitor, tempo: atraso });
  else if (vitor.vidaTotal > lorranny.vidaTotal) definirFimDeLuta({ vencedor: vitor, perdedor: lorranny, tempo: atraso });
  else definirFimDeLuta({ empate: true, tempo: atraso });
}
 
function fimDaLuta() {
  if (fimDeLuta.tratado) return; // já encaminhado (ex.: esperando a transição da campanha)
  if (fimDeLuta.partida) { SOM.tocar('vitoriaPartida'); if (!campanha.ativa) SOM.musica('vitoria'); }
  else if (!fimDeLuta.empate) SOM.tocar('vitoriaRound');
  if (fimDeLuta.partida && campanha.ativa) {
    fimDeLuta.tratado = true;
    resultadoCampanha(fimDeLuta.partida.vencedor === lorranny); // "lorranny" = jogador 1
    return;
  }
  if (fimDeLuta.partida) {
    const nome = fimDeLuta.partida.vencedor === lorranny ? CONFIG.hud.nomeEsq : CONFIG.hud.nomeDir;
    novaPartida();
    abrirMenu(`${nome} venceu a partida!`);
    return;
  }
  partida.rodada++;
  reiniciarLuta(); // próximo round
}
 
function reiniciarLuta() {
  lorranny.reset(CONFIG.arena.inicioEsq, true);
  vitor.reset(CONFIG.arena.inicioDir, false);
  cpu.resetar();
  hud.tempo = CONFIG.hud.tempo;
  if (CONFIG.especial.zerarAoReiniciar) { energiaEspecial.esq = 0; energiaEspecial.dir = 0; atualizarBarraEspecial(); }
  soltarTudo();
  paradaT = 0;
  lentaT = 0;
  fimDeLuta = null;
  introT = PARTIDA.tempoRound + PARTIDA.tempoFight;
  somRoundTocado = false;
  for (const c of Object.values(combos)) { c.n = 0; c.janela = 0; c.fade = 0; c.pop = 0; }
  cam.iniciada = false; cam.divisao = 0; cam.alvoDiv = 0;
}
 
