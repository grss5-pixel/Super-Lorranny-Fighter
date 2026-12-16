/* ==========================================================================
   COMPUTADOR — IA do adversário no modo 1 jogador.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

// Computador (modo 1 jogador): gera as mesmas entradas que o teclado.
// Ajustes da CPU = CONFIG.cpu + nível de dificuldade escolhido (CONFIG.dificuldade)
// + ajuste da fase da campanha (ritmo / defesa), se estiver na campanha.
function cfgCpu() {
  const niv = DIF.niveis[opcoes.dificuldade] || DIF.niveis[DIF.padrao];
  const c = Object.assign({}, CONFIG.cpu, niv);
  const f = campanha.ativa ? CAMPANHA.fases[campanha.fase] : null;
  if (f && f.cpu) {
    const ritmo = f.cpu.ritmo !== undefined ? f.cpu.ritmo : 1;
    const defesa = f.cpu.defesa !== undefined ? f.cpu.defesa : 1;
    c.pausaMin *= ritmo; c.pausaMax *= ritmo;
    c.chanceDefender = Math.min(1, c.chanceDefender * defesa);
    if (f.cpu.alcance !== undefined) c.alcance = f.cpu.alcance;
  }
  return c;
}
 
// sorteia uma chave de { chave: peso } entre as permitidas
function sortearPeso(pesos, permitido) {
  let total = 0;
  for (const k in pesos) if (permitido(k)) total += pesos[k];
  if (total <= 0) return null;
  let r = Math.random() * total, ultimo = null;
  for (const k in pesos) {
    if (!permitido(k) || pesos[k] <= 0) continue;
    ultimo = k;
    r -= pesos[k];
    if (r <= 0) return k;
  }
  return ultimo;
}
 
const cpu = {
  tempo: 0.8,          // tempo até poder atacar de novo
  planoAgachado: null, // 'soco' | 'chute': ataque agachado pendente (precisa ficar agachado antes)
  planoT: 0,
  defendeT: 0,         // tempo restante defendendo (andando para trás)
  agendada: null,      // defesa decidida, esperando o tempo de reação: { em, dur }
  viuAtaque: false,    // já decidiu se defende o ataque atual do oponente?
  estavaDano: false,   // no quadro anterior estava presa no stun
  semDano: 99,         // segundos desde o último golpe que ela levou
  seguidos: 0,         // golpes seguidos que ela levou (combo do oponente)
  stun: null,          // reação ao sair do stun: { tipo, espera, dur, pula, pulou }
  aproxT: 0, aproxAnda: true,
  sortear(min, max) { return min + Math.random() * (max - min); },
  resetar() {
    this.tempo = 0.8; this.planoAgachado = null; this.planoT = 0; this.defendeT = 0;
    this.agendada = null; this.viuAtaque = false; this.estavaDano = false; this.semDano = 99; this.seguidos = 0;
    this.stun = null; this.aproxT = 0; this.aproxAnda = true;
  },
 
  // escolhe um golpe conforme a mistura do nível e o que já está disponível (recargas separadas)
  escolherGolpe(eu, C, soEmPe) {
    const base = (k) => (k.startsWith('soco') ? 'soco' : 'chute');
    return sortearPeso(C.mistura || { soco: 1, chute: 1 }, (k) => eu.podeAtacar(base(k)) && !(soEmPe && k.endsWith('Agachado')));
  },
 
  // ao sair do stun: nada / defende / contra-ataca / foge (pula por cima se estiver na parede)
  escolherStun(eu, C) {
    const S = C.stun || {};
    const extra = (S.reforcoCombo || 0) * Math.max(0, this.seguidos - 1); // quanto mais apanha, mais se protege
    const noCanto = Math.min(eu.x - CONFIG.arena.limiteEsq, CONFIG.arena.limiteDir - eu.x) < 120;
    let tipo = sortearPeso({ nada: S.nada || 0, defende: (S.defende || 0) + extra, contra: S.contra || 0, foge: (S.foge || 0) + extra }, () => true) || 'nada';
    let pula = false;
    if (tipo === 'foge' && noCanto) {
      if (Math.random() < (S.fogeCanto || 0)) pula = true; else tipo = 'defende'; // encurralada: pula por cima ou se cobre
    }
    const at = S.atraso || [0, 0], du = S.duracao || [0.5, 0.8];
    return { tipo, pula, pulou: false, espera: this.sortear(at[0], at[1]), dur: this.sortear(du[0], du[1]) };
  },
 
  decidir(eu, outro, dt) {
    const C = cfgCpu();
    const e = { esq: false, dir: false, cima: false, baixo: false, socoApertado: false, chuteApertado: false };
    this.tempo -= dt;
    this.semDano += dt;
    const dx = outro.x - eu.x;
    const lado = dx > 0 ? 1 : -1; // lado em que o oponente está
    const andar = (s) => { if (s > 0) e.dir = true; else e.esq = true; };
    const atacar = (tipo) => { e[tipo === 'soco' ? 'socoApertado' : 'chuteApertado'] = true; this.tempo = this.sortear(C.pausaMin, C.pausaMax); };
 
    // preso no stun (animação de dano): não controla nada, só anota que apanhou
    if (eu.estado === 'dano') {
      if (!this.estavaDano) {
        this.estavaDano = true;
        this.seguidos = this.semDano < 2 ? this.seguidos + 1 : 1;
        this.semDano = 0;
      }
      this.planoAgachado = null; this.defendeT = 0; this.agendada = null; this.stun = null;
      return e;
    }
    if (this.estavaDano) { this.estavaDano = false; this.stun = this.escolherStun(eu, C); } // o stun acabou: escolhe como reagir
    if (eu.caido) return e;
 
    // reação ao stun
    if (this.stun) {
      const s = this.stun;
      const perto0 = Math.abs(dx) <= C.alcance;
      if (s.espera > 0) { s.espera -= dt; return e; } // ainda atordoada, parada
      s.dur -= dt;
      if (s.dur <= 0) {
        this.stun = null;
      } else if (s.tipo === 'defende') {
        if (!eu.noAr) andar(-lado); // defende andando para trás
        return e;
      } else if (s.tipo === 'foge') {
        if (s.pula) {
          if (!s.pulou && !eu.noAr) { s.pulou = true; e.cima = true; andar(lado); return e; } // pula por cima de você
          this.stun = null;
        } else {
          andar(-lado);
          return e;
        }
      } else if (s.tipo === 'contra') {
        if (perto0 && !eu.noAr) {
          const g = this.escolherGolpe(eu, C, true);
          if (g) { atacar(g); this.stun = null; return e; }
        } else if (!eu.noAr) {
          andar(lado);
        }
        return e;
      } else {
        return e; // 'nada': fica parada
      }
    }
 
    if (this.planoAgachado) {
      this.planoT -= dt;
      e.baixo = true;
      if (eu.estado === 'agachar' && eu.podeAtacar(this.planoAgachado)) {
        atacar(this.planoAgachado);
        this.planoAgachado = null;
      } else if (this.planoT <= 0) {
        this.planoAgachado = null;
      }
      return e;
    }
 
    if (eu.atacando) return e;
 
    const perto = Math.abs(dx) <= C.alcance;
 
    // defesa: a cada ataque do oponente que chega perto, sorteia uma vez se vai bloquear (e demora o tempo de reação)
    if (outro.atacando && !this.viuAtaque) {
      this.viuAtaque = true;
      if (perto && !eu.noAr && Math.random() < C.chanceDefender) {
        const r = C.reacao || [0.1, 0.3], d = C.duracaoDefesa || [0.35, 0.7];
        this.agendada = { em: this.sortear(r[0], r[1]), dur: this.sortear(d[0], d[1]) };
      }
    } else if (!outro.atacando) {
      // o golpe do oponente acabou: pode contra-atacar (punir)
      if (this.viuAtaque && perto && !eu.noAr && Math.random() < (C.punir || 0)) {
        this.tempo = Math.min(this.tempo, this.sortear(0, C.punirAtraso || 0.3));
      }
      this.viuAtaque = false;
    }
    if (this.agendada) {
      this.agendada.em -= dt;
      if (this.agendada.em <= 0) {
        this.defendeT = this.agendada.dur;
        this.agendada = null;
      }
    }
    if (this.defendeT > 0 && !eu.noAr) {
      this.defendeT -= dt;
      andar(-lado); // bloqueia andando para trás
      return e;
    }
 
    if (eu.noAr) {
      if (perto && this.tempo <= 0) {
        const g = this.escolherGolpe(eu, C, true);
        if (g) atacar(g);
      }
      return e;
    }
 
    if (!perto) {
      // aproximação: a agressividade decide se avança ou hesita
      this.aproxT -= dt;
      if (this.aproxT <= 0) { this.aproxAnda = Math.random() < C.agressividade; this.aproxT = this.sortear(0.25, 0.7); }
      if (this.aproxAnda) {
        andar(lado);
        if (Math.random() < dt * (C.pular || 0)) e.cima = true;
      }
      return e;
    }
 
    if (this.tempo > 0 || !(eu.podeAtacar('soco') || eu.podeAtacar('chute'))) {
      // espera perto, às vezes recuando um pouco
      if (Math.random() < dt * (C.recuar || 0)) andar(-lado);
      return e;
    }
 
    const g = this.escolherGolpe(eu, C, false);
    if (!g) return e;
    if (g.endsWith('Agachado')) {
      this.planoAgachado = g.startsWith('soco') ? 'soco' : 'chute';
      this.planoT = 0.5;
      e.baixo = true;
      return e;
    }
    atacar(g);
    return e;
  },
};
 
