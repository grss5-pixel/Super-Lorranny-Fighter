/* ==========================================================================
   LUTADOR — classe Lutador: estado, física, animação, dano e caixas de colisão.
   (script comum: compartilha as variáveis dos outros arquivos de js/)
   ========================================================================== */

'use strict';

const ATAQUES = ['soco', 'chute', 'socoAgachado', 'chuteAgachado', 'socoAereo', 'chuteAereo'];
 
class Lutador {
  constructor(def, x, olhaDireita) {
    this.def = def;
    this.oponente = null;
    this.reset(x, olhaDireita);
  }
 
  reset(x, olhaDireita) {
    this.x = x;
    this.direita = olhaDireita;
    this.alturaPulo = 0;   // 0 = no chão; negativo = no ar (sobe)
    this.vx = 0;
    this.vy = 0;
    this.noAr = false;
    this.ataquesNoAr = 0;  // ataques já feitos neste pulo
    this.jaAcertou = false; // o golpe atual já acertou alguém?
    this.recuoT = 0;       // tempo restante do empurrão de quem levou o golpe
    this.recuoVel = 0;
    this.andandoParaTras = false;
    this.guardaT = 0;
    this.recarga = { soco: 0, chute: 0 };      // tempo até poder atacar de novo
    const V = CONFIG.combate.vida;
    this.barra1 = V.barra1; // roxa (esgota primeiro)
    this.barra2 = V.barra2; // amarela
    this.rastro1 = V.barra1; // "rastro" de dano (efeito visual, desce atrás da barra)
    this.rastro2 = V.barra2;
    this.rastroEspera = 0;
    this.trocar('parado', true);
  }
 
  get vidaTotal() { return this.barra1 + this.barra2; }
 
  get derrotado() { return this.vidaTotal <= 0; }
 
  podeAtacar(tipo) { return this.recarga[tipo] <= 0; }
 
  // "soco" ou "chute", conforme o golpe em andamento (em pé, agachado ou no ar)
  get tipoDeGolpe() {
    if (this.estado.startsWith('soco')) return 'soco';
    if (this.estado.startsWith('chute')) return 'chute';
    return null;
  }
 
  tirarVida(dano) {
    const da1 = Math.min(this.barra1, dano);
    this.barra1 -= da1;
    this.barra2 = Math.max(0, this.barra2 - (dano - da1));
    this.rastroEspera = 0.45;
  }
 
  atualizarRastro(dt) {
    if (this.rastroEspera > 0) { this.rastroEspera -= dt; return; }
    const V = CONFIG.combate.vida;
    this.rastro1 = Math.max(this.barra1, this.rastro1 - V.barra1 * 0.8 * dt);
    this.rastro2 = Math.max(this.barra2, this.rastro2 - V.barra2 * 0.8 * dt);
  }
 
  get estado() { return this.anim.nome; }
 
  get atacando() { return ATAQUES.includes(this.estado); }
 
  // defendendo = segurando a guarda (inclui a preparação); guardaAtiva = já no quadro de bloqueio (reduz o dano)
  // caído = derrotado: lançado, caindo ou deitado no chão (sem controle)
  get caido() { return this.estado === 'derrota' || this.estado === 'derrotaChao'; }
 
  get defendendo() { return this.estado === 'defesa'; }
 
  get guardaAtiva() {
    if (this.estado === 'defesa') return this.anim.passo >= 1;
    return this.estado === 'andando' && this.andandoParaTras; // defender = andar para trás (em relação ao oponente)
  }
 
  get atacandoNoAr() { return this.estado === 'socoAereo' || this.estado === 'chuteAereo'; }
 
  get atacandoAgachado() { return this.estado === 'socoAgachado' || this.estado === 'chuteAgachado'; }
 
  trocar(nome, forcar = false) {
    if (!forcar && this.anim && this.anim.nome === nome) return;
    this.anim = { nome, passo: 0, tempo: 0, terminou: false };
  }
 
  avancarAnimacao(ms) {
    const a = this.anim;
    const def = this.def.animacoes[a.nome];
    if (a.terminou) return;
    a.tempo += ms;
    while (a.tempo >= def.duracao[a.passo]) {
      a.tempo -= def.duracao[a.passo];
      if (a.passo + 1 >= def.sequencia.length) {
        if (def.loop) { a.passo = 0; }
        else { a.terminou = true; a.tempo = 0; break; } // fica no último quadro
      } else {
        a.passo++;
      }
    }
  }
 
  get quadroAtual() {
    const def = this.def.animacoes[this.anim.nome];
    if (def.porVelocidade) {
      // escolhe o quadro pela velocidade vertical: subida → topo → descida
      const vMax = CONFIG.fisica.velPulo;
      const n = def.sequencia.length;
      const t = (this.vy + vMax) / (2 * vMax);
      const i = Math.max(0, Math.min(n - 1, Math.floor(t * n)));
      return def.sequencia[i];
    }
    return def.sequencia[this.anim.passo];
  }
 
  voltarAoNormal() {
    this.trocar(this.noAr ? 'pulo' : 'parado');
  }
 
  iniciarAtaque(tipo) {
    const sufixo = this.noAr ? 'Aereo' : (this.estado === 'agachar' ? 'Agachado' : '');
    if (this.noAr) this.ataquesNoAr++;
    this.jaAcertou = false;
    this.recarga[tipo] = CONFIG.combate.recarga[tipo];
    SOM.tocar(tipo + 'Ar');
    this.trocar(tipo + sufixo, true);
  }
 
  levarDano(atacante, dano) {
    this.tirarVida(dano);
    this.trocar('dano', true);
    this.jaAcertou = false;
    const sentido = this.x >= atacante.x ? 1 : -1;
    this.recuoVel = sentido * CONFIG.regras.recuoAoAcertar;
    this.recuoT = CONFIG.regras.duracaoRecuo;
  }
 
  // golpe final: perde o controle, é lançado para trás e cai
  derrotar(atacante) {
    const D = CONFIG.combate.derrota;
    this.noAr = true;
    this.ataquesNoAr = 0;
    this.vy = -D.velPulo;
    this.vx = (this.x >= atacante.x ? 1 : -1) * D.velX;
    this.recuoT = 0;
    this.trocar('derrota', true);
  }
 
  // golpe bloqueado: só uma fração do dano passa, empurrão menor e sem animação de dano
  defender(atacante, dano) {
    const D = CONFIG.defesa;
    this.tirarVida(dano * D.fatorDano);
    if (this.estado !== 'defesa') {
      this.trocar('defesa', true);
      this.anim.passo = 1;            // já no quadro de bloqueio
      this.guardaT = D.tempoGuardaAuto;
    }
    const sentido = this.x >= atacante.x ? 1 : -1;
    this.recuoVel = sentido * D.recuo;
    this.recuoT = D.duracaoRecuo;
  }
 
  movimento(direcao, e, F) {
    if (this.noAr) {
      this.trocar('pulo');           // no ar: mantém a direção do pulo
      return;
    }
    if (e.baixo) {
      this.trocar('agachar');
      this.vx = 0;
      return;
    }
    if (this.estado === 'agachar' || (this.estado === 'levantar' && !this.anim.terminou)) {
      this.trocar('levantar');
      this.vx = 0;
      return;
    }
    if (e.cima || e.cimaApertado) {
      this.noAr = true;
      this.ataquesNoAr = 0;
      this.vy = -F.velPulo;
      this.vx = direcao * (F.velPuloX || F.velAndar);
      SOM.tocar('pulo');
      this.trocar('pulo', true);
      return;
    }
    if (direcao) {
      this.trocar('andando');
      this.vx = direcao * F.velAndar;
      return;
    }
    this.trocar('parado');
    this.vx = 0;
  }
 
  atualizar(dt, e) {
    const F = CONFIG.fisica;
    const R = CONFIG.regras;
    const ms = dt * 1000;
    const direcao = e.dir && !e.esq ? 1 : e.esq && !e.dir ? -1 : 0;
    this.guardaT = Math.max(0, this.guardaT - dt);
    this.andandoParaTras = !this.noAr && direcao !== 0 && direcao === (this.direita ? -1 : 1);
 
    this.recuoT = Math.max(0, this.recuoT - dt);
    this.recarga.soco  = Math.max(0, this.recarga.soco  - dt);
    this.recarga.chute = Math.max(0, this.recarga.chute - dt);
 
    if (this.caido) {
      this.avancarAnimacao(ms); // sem controle: só a física abaixo age
    } else if (this.estado === 'dano') {
      this.avancarAnimacao(ms);
      if (this.anim.terminou) this.voltarAoNormal();
      if (!this.noAr) this.vx = 0;
    } else if (this.atacando) {
      this.avancarAnimacao(ms * CONFIG.combate.velocidadeGolpe[this.tipoDeGolpe]);
      if (this.anim.terminou) {
        if (this.atacandoAgachado) {
          // volta ao agachado já no último quadro; o movimento decide se levanta
          this.trocar('agachar', true);
          this.anim.passo = this.def.animacoes.agachar.sequencia.length - 1;
          this.anim.terminou = true;
        } else {
          this.voltarAoNormal();
        }
      }
      if (!this.noAr) this.vx = 0; // no chão o golpe é parado
    } else if (this.estado === 'defesaFim') {
      // recuperação da defesa: toca o quadro e volta ao normal
      this.avancarAnimacao(ms);
      if (this.anim.terminou) this.voltarAoNormal();
      this.vx = 0;
    } else if (this.estado === 'defesa') {
      // pose de bloqueio depois de aparar um golpe; se o jogador continua segurando para trás, volta a andar já em guarda
      this.avancarAnimacao(ms);
      this.vx = 0;
      if (this.guardaT <= 0 && this.anim.passo >= 1) {
        if (this.andandoParaTras) this.movimento(direcao, e, F);
        else this.trocar('defesaFim', true);
      }
    } else {
      const tipo = e.socoApertado ? 'soco' : e.chuteApertado ? 'chute' : null;
      const agachado = this.estado === 'agachar';
      const podeNoAr = !this.noAr || this.ataquesNoAr < F.ataquesAereosPorPulo;
      const permitido = tipo && this.podeAtacar(tipo) && podeNoAr && (!agachado || (tipo === 'soco' ? R.socarAgachado : R.chutarAgachado));
      if (permitido) {
        this.iniciarAtaque(tipo);
        if (!this.noAr) this.vx = 0;
      } else {
        this.movimento(direcao, e, F);
        this.avancarAnimacao(ms);
      }
    }
 
    // empurrão de quem levou o golpe sobrepõe a velocidade normal
    if (this.recuoT > 0) this.vx = this.recuoVel;
 
    // vira para o oponente (só quando não está atacando)
    if (!this.atacando && !this.caido && this.oponente) this.direita = this.oponente.x >= this.x;
 
    // física vertical
    if (this.noAr) {
      if (this.atacandoNoAr && F.ataqueAereoParaY) this.vy = 0;
      else this.vy += F.gravidade * dt;
      this.alturaPulo += this.vy * dt;
      if (this.alturaPulo >= 0) {
        this.alturaPulo = 0;
        this.vy = 0;
        this.noAr = false;
        this.ataquesNoAr = 0; // pousou: libera o ataque aéreo de novo
        if (this.estado !== 'derrota') SOM.tocar('pouso');
        if (this.estado === 'derrota') { this.trocar('derrotaChao'); this.vx = 0; }
        else if (this.estado === 'pulo' || this.atacandoNoAr) this.voltarAoNormal();
      }
    }
 
    this.x += this.vx * dt;
    this.x = Math.max(CONFIG.arena.limiteEsq, Math.min(CONFIG.arena.limiteDir, this.x));
  }
 
  get caixaCorpo() {
    const c = this.def.caixas;
    const agachado = this.estado === 'agachar' || this.atacandoAgachado;
    return this.caixaNoMundo(agachado ? c.corpoAgachado : c.corpoEmPe);
  }
 
  get caixaAtaque() {
    if (!this.atacando) return null;
    const c = this.def.caixas[this.estado + 'Ataque'];
    if (!c || !c.quadros.includes(this.quadroAtual)) return null;
    return this.caixaNoMundo(c);
  }
 
  caixaNoMundo(c) {
    const y = CONFIG.arena.chaoY + this.alturaPulo + c.y;
    const x = this.direita ? this.x + c.x : this.x - c.x - c.w;
    return { x, y, w: c.w, h: c.h };
  }
}
 
