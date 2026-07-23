import Phaser from 'phaser';
import { applyCpuDecision, chooseCpuDecision } from './ai';
import { animationForState, animationFrames, ATHLETE_SPRITESHEET } from './animations';
import {
  advanceAfterPoint,
  applyContact,
  createMatchState,
  isMatchOver,
  randomForState,
  resolvePoint,
  resultForState,
  tickMatch,
  updateAttackCharge,
} from './matchLogic';
import {
  canContact,
  clampCourtX,
  CPU_BASELINE_X,
  ATTACK_CHARGE_DURATION_MS,
  attackTimingFor,
  createTrajectoryPlan,
  FLOOR_Y,
  isFloorContact,
  isNetCollision,
  isOutOfBounds,
  launchBall,
  projectCourtPoint,
  PLAYER_BASELINE_X,
  SERVE_DEPTH,
  stepBall,
  type TrajectoryPlan,
} from './physics';
import { createGameRandom } from './random';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type ContactIntent,
  type GameDifficulty,
  type GameEvent,
  type MatchState,
  type RallyOutcome,
  type Side,
} from './types';

export const GAME_EVENTS = {
  start: 'volleyball:start',
  state: 'volleyball:state',
  event: 'volleyball:event',
  result: 'volleyball:result',
} as const;

const CPU_SERVE_DELAY_MS = 2000;

export interface GameAssets {
  athletes: string;
  volleyball: string;
  background: string;
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    this.scene.start('preload');
  }
}

export class PreloadScene extends Phaser.Scene {
  private readonly assets: GameAssets;

  constructor(assets: GameAssets) {
    super('preload');
    this.assets = assets;
  }

  preload() {
    this.load.spritesheet('athletes', this.assets.athletes, ATHLETE_SPRITESHEET);
    this.load.image('volleyball', this.assets.volleyball);
    this.load.image('court-background', this.assets.background);

    const progress = this.add.graphics();
    this.load.on('progress', (value: number) => {
      progress.clear();
      progress.fillStyle(0xf6d365, 1);
      progress.fillRect(GAME_WIDTH * 0.2, GAME_HEIGHT * 0.54, GAME_WIDTH * 0.6 * value, 8);
    });
    this.load.on('complete', () => progress.destroy());
  }

  create() {
    this.scene.start('title');
  }
}

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create() {
    this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'court-background')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    const veil = this.add.graphics();
    veil.fillStyle(0x06121f, 0.52);
    veil.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    veil.fillStyle(0xf6d365, 0.12);
    veil.fillCircle(1040, 122, 112);
    this.add
      .text(GAME_WIDTH / 2, 170, 'COURT//BREAK', {
        color: '#f6d365',
        fontFamily: 'monospace',
        fontSize: '66px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 252, 'PIXEL BEACH VOLLEYBALL / 01', {
        color: '#f3efe6',
        fontFamily: 'monospace',
        fontSize: '19px',
        letterSpacing: 5,
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 498, 'Move. Read the arc. Make the next touch useful.', {
        color: '#d5e5ff',
        fontFamily: 'monospace',
        fontSize: '18px',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 540, 'SPACE / ENTER to serve', {
        color: '#f6d365',
        fontFamily: 'monospace',
        fontSize: '15px',
      })
      .setOrigin(0.5);
    this.game.events.emit('volleyball:title-ready');
  }
}

interface Burst {
  x: number;
  y: number;
  color: number;
  life: number;
  size: number;
}

export class MatchScene extends Phaser.Scene {
  private state: MatchState = createMatchState();
  private player!: Phaser.GameObjects.Sprite;
  private cpu!: Phaser.GameObjects.Sprite;
  private ball!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private cpuShadow!: Phaser.GameObjects.Ellipse;
  private court!: Phaser.GameObjects.Graphics;
  private effects!: Phaser.GameObjects.Graphics;
  private timingGuide!: Phaser.GameObjects.Graphics;
  private keys!: Record<
    'a' | 'd' | 'w' | 's' | 'space' | 'shift' | 'enter' | 'escape' | 'm',
    Phaser.Input.Keyboard.Key
  >;
  private cpuClock = 0;
  private pointClock = 0;
  private serveClock = 0;
  private phaseBeforePause: MatchState['phase'] | null = null;
  private previousPoint = { x: PLAYER_BASELINE_X, y: SERVE_DEPTH, z: 0.1 };
  private ballTrail: Array<{ x: number; y: number; scale: number }> = [];
  private bursts: Burst[] = [];
  private attackCharging = false;
  private chargeClock = 0;
  private activeTrajectory: TrajectoryPlan | null = null;
  private trajectoryClock = 0;
  private trajectorySettled = false;

  constructor() {
    super('match');
  }

  create(data: { difficulty?: GameDifficulty } = {}) {
    this.state = createMatchState(this.seedFromUrl(), data.difficulty ?? 'normal');
    this.cpuClock = 0;
    this.pointClock = 0;
    this.serveClock = 0;
    this.attackCharging = false;
    this.chargeClock = 0;
    this.activeTrajectory = null;
    this.trajectoryClock = 0;
    this.trajectorySettled = false;
    this.ballTrail = [];
    this.bursts = [];

    this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'court-background')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(-10);
    this.court = this.add.graphics().setDepth(-5);
    this.effects = this.add.graphics().setDepth(8);
    this.timingGuide = this.add.graphics().setDepth(9);
    this.drawCourtOverlay();

    this.playerShadow = this.add.ellipse(260, 518, 120, 24, 0x233242, 0.35).setDepth(1);
    this.cpuShadow = this.add.ellipse(1020, 518, 120, 24, 0x233242, 0.35).setDepth(1);
    this.player = this.add
      .sprite(260, 520, 'athletes', 0)
      .setScale(0.5)
      .setOrigin(0.5, 1)
      .setDepth(4);
    this.cpu = this.add
      .sprite(1020, 520, 'athletes', 8)
      .setScale(0.5)
      .setFlipX(true)
      .setOrigin(0.5, 1)
      .setDepth(4);
    this.ball = this.add.image(310, 380, 'volleyball').setScale(0.07).setDepth(6);

    this.keys = {
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      s: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      enter: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      escape: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      m: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M),
    };
    this.emitState();
  }

  update(_time: number, delta: number) {
    if (this.state.phase === 'paused' || this.state.phase === 'result') return;
    const simulationDelta = this.precisionDelta(delta);
    this.state = tickMatch(this.state, simulationDelta);
    this.handleInput(simulationDelta);
    this.updateCpu(simulationDelta);
    this.updateBall(simulationDelta);
    this.updateCharge(delta);
    this.updateEffects(delta);

    if (this.state.phase === 'serve' && this.state.serveSide === 'cpu') {
      this.serveClock += simulationDelta;
      if (this.serveClock >= CPU_SERVE_DELAY_MS) this.performCpuServe();
    } else {
      this.serveClock = 0;
    }

    if (this.state.phase.startsWith('cpu-')) {
      this.cpuClock += simulationDelta;
      const cpuContactDelay = this.cpuContactDelay();
      if (this.cpuClock > cpuContactDelay) this.performCpuContact();
    }
    if (this.state.phase === 'point') {
      this.pointClock += simulationDelta;
      if (this.pointClock > 900) this.finishPoint();
    }
    this.emitState();
  }

  pauseMatch() {
    if (this.state.phase === 'result') return;
    const paused = this.state.phase !== 'paused';
    if (paused) this.phaseBeforePause = this.state.phase;
    this.state = {
      ...this.state,
      phase: paused ? 'paused' : (this.phaseBeforePause ?? 'serve'),
    };
    if (!paused) this.phaseBeforePause = null;
    this.emit({ type: 'pause', paused });
    this.emitState();
  }

  toggleMute() {
    this.state = { ...this.state, muted: !this.state.muted };
    this.emitState();
  }

  handleAction(action: 'serve' | 'pass' | 'set' | 'attack' | 'special' | 'context') {
    if (action === 'context') {
      this.handleContextAction();
      return;
    }
    if (action === 'attack' || action === 'special') {
      this.tryPlayerContact('attack', 65);
      return;
    }
    this.tryPlayerContact(action);
  }

  handleSpaceDown() {
    if (this.state.phase !== 'player-attack') this.handleContextAction();
  }

  handleSpaceUp() {
    if (this.attackCharging) this.releaseAttack();
  }

  beginAttackCharge() {
    if (
      (this.state.phase !== 'player-set' && this.state.phase !== 'player-attack') ||
      this.attackCharging
    )
      return;
    this.attackCharging = true;
    this.chargeClock = 0;
    this.state = updateAttackCharge(this.state, true, 0);
    this.emitState();
  }

  releaseAttack() {
    if (!this.attackCharging) {
      if (this.state.phase === 'player-set' || this.state.phase === 'player-attack')
        this.tryPlayerContact('attack', 65);
      return;
    }
    const percent = Math.min(
      100,
      Math.max(1, (this.chargeClock / ATTACK_CHARGE_DURATION_MS) * 100),
    );
    this.attackCharging = false;
    this.state = updateAttackCharge(this.state, false, percent);
    this.tryPlayerContact('attack', percent);
  }

  private handleInput(delta: number) {
    const speed = delta * 0.00055;
    const isPlayerServing = this.state.phase === 'serve' && this.state.serveSide === 'player';
    if (isPlayerServing) {
      // The serve is a deliberate baseline routine. Keep the avatar and ball
      // anchored even if movement/jump keys are held before the toss.
      this.state.player.x = PLAYER_BASELINE_X;
      this.state.player.y = 0;
      this.state.player.vy = 0;
    } else {
      if (this.keys.a.isDown) {
        this.state.player.x = clampCourtX(this.state.player.x - speed, 'left');
        this.state.player.facing = -1;
      }
      if (this.keys.d.isDown) {
        this.state.player.x = clampCourtX(this.state.player.x + speed, 'left');
        this.state.player.facing = 1;
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.w) && this.state.player.y === 0) {
        this.state.player.vy = 2.8;
        this.spawnBurst(this.state.player.x, FLOOR_Y, 0xf6d365, 20);
      }
    }

    if (
      this.keys.shift.isDown &&
      (this.state.phase === 'player-set' || this.state.phase === 'player-attack')
    )
      this.beginAttackCharge();
    if (!this.keys.shift.isDown && this.attackCharging) this.releaseAttack();
    if (Phaser.Input.Keyboard.JustDown(this.keys.space) && this.state.phase !== 'player-attack') {
      this.handleContextAction();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.enter)) this.handleContextAction();
    if (Phaser.Input.Keyboard.JustDown(this.keys.escape)) this.pauseMatch();
    if (Phaser.Input.Keyboard.JustDown(this.keys.m)) this.toggleMute();

    if (!isPlayerServing) {
      this.state.player.y = Math.min(
        1.15,
        Math.max(0, this.state.player.y + this.state.player.vy * (delta / 1000)),
      );
      if (this.state.player.y >= 1.15 && this.state.player.vy > 0) this.state.player.vy = 0;
      this.state.player.vy -= delta * 0.0031;
      if (this.keys.s.isDown && this.state.player.y > 0) this.state.player.vy -= delta * 0.006;
    }
    if (this.state.player.y === 0) this.state.player.vy = 0;
  }

  private updateCharge(delta: number) {
    if (!this.attackCharging) return;
    this.chargeClock += delta;
    const percent = Math.min(100, (this.chargeClock / ATTACK_CHARGE_DURATION_MS) * 100);
    this.state = updateAttackCharge(this.state, true, percent);
  }

  private precisionDelta(delta: number) {
    const attackWindow = this.state.phase === 'player-set' || this.state.phase === 'player-attack';
    const airborne = this.state.player.y > 0.04;
    return this.attackCharging && attackWindow && airborne ? delta * 0.22 : delta;
  }

  private cpuContactDelay() {
    const practice = this.state.difficulty === 'practice';
    if (this.state.phase === 'cpu-receive') return practice ? 720 : 420;
    if (this.state.phase === 'cpu-set') return practice ? 900 : 560;
    return practice ? 1080 : 700;
  }

  private handleContextAction() {
    if (this.state.phase === 'serve' && this.state.serveSide === 'player')
      this.tryPlayerContact('serve');
    else if (this.state.phase === 'player-receive') this.tryPlayerContact('pass');
    else if (this.state.phase === 'player-set') this.tryPlayerContact('set');
    else if (this.state.phase === 'player-attack') this.tryPlayerContact('attack', 65);
  }

  private tryPlayerContact(intent: ContactIntent, power = 65) {
    if (
      this.state.phase === 'paused' ||
      this.state.phase === 'point' ||
      this.state.phase === 'result'
    )
      return;
    const expected =
      this.state.phase === 'serve'
        ? 'serve'
        : this.state.phase === 'player-receive'
          ? 'pass'
          : this.state.phase === 'player-set'
            ? 'set'
            : 'attack';
    const directAttack = intent === 'attack' && this.state.phase === 'player-set';
    if (intent !== expected && !directAttack) return;
    if (intent !== 'serve' && !canContact(this.state.ball, this.state.player, 'player', intent))
      return;

    const roll = this.state.rally === 1 ? 0.9 : randomForState(this.state)();
    const next = applyContact(this.state, 'player', intent, roll);
    if (next === this.state) return;
    this.state = next;
    this.launchForContact('player', intent, power);
    this.contactFeedback('player', intent);
    this.emit({ type: 'contact', side: 'player', intent, quality: next.contactQuality ?? 'clean' });
    this.cpuClock = 0;
  }

  private performCpuContact() {
    const decision = chooseCpuDecision(this.state, randomForState(this.state));
    if (!decision.intent) return;
    // The CPU uses the same readable jump-spike rule as the player. Trigger a
    // jump during its attack approach so a CPU attack clears the net instead
    // of becoming a repeated grounded net fault.
    if (decision.intent === 'attack' && this.state.cpu.y === 0) {
      this.state.cpu.vy = 2.55;
    }
    if (!canContact(this.state.ball, this.state.cpu, 'cpu', decision.intent)) return;
    const next = applyCpuDecision(this.state, decision);
    if (next === this.state) return;
    this.state = next;
    this.launchForContact('cpu', decision.intent, decision.power);
    this.contactFeedback('cpu', decision.intent);
    this.cpuClock = 0;
    this.emit({
      type: 'contact',
      side: 'cpu',
      intent: decision.intent,
      quality: next.contactQuality ?? 'clean',
    });
  }

  private performCpuServe() {
    if (this.state.phase !== 'serve' || this.state.serveSide !== 'cpu') return;
    const next = applyContact(this.state, 'cpu', 'serve', 0.9);
    if (next === this.state) return;
    this.state = next;
    this.launchForContact('cpu', 'serve', 58);
    this.contactFeedback('cpu', 'serve');
    this.serveClock = 0;
    this.emit({
      type: 'contact',
      side: 'cpu',
      intent: 'serve',
      quality: next.contactQuality ?? 'clean',
    });
  }

  private launchForContact(side: Side, intent: ContactIntent, power: number) {
    const athlete = side === 'player' ? this.state.player : this.state.cpu;
    const serving = intent === 'serve';
    const from = {
      x: serving ? (side === 'player' ? PLAYER_BASELINE_X : CPU_BASELINE_X) : athlete.x,
      y: serving ? SERVE_DEPTH : 0.58,
      z: serving ? 0.16 : Math.min(0.9, 0.15 + athlete.y * 0.62),
    };
    const airborne = intent === 'attack' && (athlete.y > 0.25 || side === 'cpu');
    const setJitter = intent === 'set' ? (randomForState(this.state)() - 0.5) * 0.05 : 0;
    const plan = createTrajectoryPlan(side, intent, from, power, airborne, setJitter);
    this.previousPoint = { ...from };
    this.state = {
      ...this.state,
      ball: launchBall(this.state.ball, plan),
      lastTrajectory: plan.type,
      lastOutcome: 'in-play',
    };
    this.activeTrajectory = plan;
    this.trajectoryClock = 0;
    this.trajectorySettled = false;
    this.ballTrail = [];
  }

  private updateCpu(delta: number) {
    const isCpuServing = this.state.phase === 'serve' && this.state.serveSide === 'cpu';
    if (isCpuServing) {
      this.state.cpu.x = CPU_BASELINE_X;
      this.state.cpu.y = 0;
      this.state.cpu.vy = 0;
      return;
    }
    const target =
      this.state.phase === 'cpu-receive' || this.state.phase === 'cpu-set'
        ? clampCourtX(this.state.ball.x, 'right')
        : this.state.phase === 'cpu-attack'
          ? 0.62
          : CPU_BASELINE_X;
    this.state.cpu.x += (target - this.state.cpu.x) * Math.min(1, delta * 0.006);
    this.state.cpu.facing = this.state.cpu.x < this.state.ball.x ? 1 : -1;
    if (this.state.phase === 'cpu-attack' && this.state.cpu.y === 0) this.state.cpu.vy = 2.55;
    this.state.cpu.y = Math.min(
      1.15,
      Math.max(0, this.state.cpu.y + this.state.cpu.vy * (delta / 1000)),
    );
    if (this.state.cpu.y >= 1.15 && this.state.cpu.vy > 0) this.state.cpu.vy = 0;
    this.state.cpu.vy -= delta * 0.0031;
    if (this.state.cpu.y === 0) this.state.cpu.vy = 0;
  }

  private updateBall(delta: number) {
    if (this.state.phase === 'serve' && this.state.ball.vx === 0) {
      this.ballTrail = [];
      this.renderBall(this.state.ball);
      this.renderActors();
      return;
    }

    const nextBall = this.state.phase === 'point' ? this.state.ball : this.stepActiveBall(delta);
    this.state = { ...this.state, ball: nextBall };
    this.renderBall(nextBall);
    this.renderActors();
  }

  private stepActiveBall(delta: number) {
    const frameDelta = Math.min(64, Math.max(0, delta)) / 1000;
    this.trajectoryClock += frameDelta;
    let nextBall = stepBall(this.state.ball, delta);
    if (this.activeTrajectory && this.trajectoryClock >= this.activeTrajectory.duration) {
      this.trajectorySettled = true;
    }
    if (this.activeTrajectory && this.trajectorySettled) {
      nextBall = {
        ...nextBall,
        x: this.activeTrajectory.to.x,
        y: this.activeTrajectory.to.y,
        vx: 0,
        vy: 0,
      };
    }
    const current = { x: nextBall.x, y: nextBall.y, z: nextBall.z };

    if (isNetCollision(this.previousPoint, current)) {
      this.resolveBallPoint(
        nextBall,
        'net',
        this.state.ball.lastContactSide === 'player' ? 'cpu' : 'player',
        'net-hit',
      );
    } else if (isFloorContact(current)) {
      const faultingSide = current.x < 0.5 ? 'player' : 'cpu';
      this.resolveBallPoint(
        nextBall,
        'floor',
        faultingSide === 'player' ? 'cpu' : 'player',
        'floor-contact',
      );
    } else if (isOutOfBounds(current)) {
      const faultingSide = this.state.ball.lastContactSide ?? (current.x < 0.5 ? 'player' : 'cpu');
      this.resolveBallPoint(
        nextBall,
        'out',
        faultingSide === 'player' ? 'cpu' : 'player',
        'out-of-bounds',
      );
    }

    this.previousPoint = current;
    return nextBall;
  }

  private resolveBallPoint(
    ball: MatchState['ball'],
    outcome: RallyOutcome,
    winner: Side,
    fault: MatchState['lastFault'],
  ) {
    this.state = {
      ...resolvePoint({ ...this.state, ball, lastFault: fault, lastOutcome: outcome }, winner),
      lastOutcome: outcome,
    };
    this.spawnBurst(ball.x, ball.y, outcome === 'net' ? 0xff8a65 : 0xf6d365, 28);
    if (outcome === 'net') this.cameras.main.shake(130, 0.003);
    this.emit({ type: 'point', winner, fault });
  }

  private renderBall(ball: MatchState['ball']) {
    const projected = projectCourtPoint({
      x: Math.max(0.035, Math.min(0.965, ball.x)),
      y: Math.max(0.08, Math.min(0.88, ball.y)),
      z: Math.max(0, Math.min(1.1, ball.z)),
    });
    this.ball.setPosition(projected.x, projected.y).setScale(0.055 * projected.scale);
    this.ball.setAngle(this.ball.angle + ball.spin * 0.08);
    this.ballTrail.unshift({ x: projected.x, y: projected.y, scale: projected.scale });
    if (this.ballTrail.length > 7) this.ballTrail.pop();
    this.renderTimingGuide(ball);
  }

  private renderTimingGuide(ball: MatchState['ball']) {
    this.timingGuide.clear();
    const attackWindow = this.state.phase === 'player-set' || this.state.phase === 'player-attack';
    if (!attackWindow) return;

    const timing = attackTimingFor(ball, this.state.player);
    const color =
      timing === 'sweet-spot'
        ? 0x70d7df
        : timing === 'early'
          ? 0xf6d365
          : timing === 'late'
            ? 0xff8a65
            : 0x9baabd;
    const radius = 18 + Math.sin(this.time.now * 0.01) * 3;
    const projected = projectCourtPoint({
      x: Math.max(0.035, Math.min(0.965, ball.x)),
      y: Math.max(0.08, Math.min(0.88, ball.y)),
      z: Math.max(0, Math.min(1.1, ball.z)),
    });
    this.timingGuide.lineStyle(3, color, this.attackCharging ? 0.95 : 0.5);
    this.timingGuide.strokeCircle(projected.x, projected.y, radius);
    this.timingGuide.lineBetween(projected.x - 28, projected.y, projected.x - 12, projected.y);
    this.timingGuide.lineBetween(projected.x + 12, projected.y, projected.x + 28, projected.y);
  }

  private renderActors() {
    this.renderActor('player', this.player, this.playerShadow);
    this.renderActor('cpu', this.cpu, this.cpuShadow);
  }

  private renderActor(
    side: Side,
    sprite: Phaser.GameObjects.Sprite,
    shadow: Phaser.GameObjects.Ellipse,
  ) {
    const athlete = side === 'player' ? this.state.player : this.state.cpu;
    const animation = animationForState(side, athlete.y, athlete.action, this.state.cpuState);
    const frames = animationFrames(side, animation).frames;
    const frame =
      frames[Math.floor(this.time.now / animationFrames(side, animation).rate) % frames.length] ??
      0;
    const screenX = athlete.x * GAME_WIDTH;
    const screenY = 520 - athlete.y * 130;
    const depth = 0.46 + athlete.y * 0.12;
    sprite
      .setPosition(screenX, screenY)
      .setFrame(frame)
      .setScale(depth)
      .setFlipX(side === 'cpu');
    sprite.setDepth(4 + athlete.y);
    shadow
      .setPosition(screenX, 520)
      .setScale(1 - athlete.y * 0.45, 1)
      .setAlpha(0.35 - athlete.y * 0.12);
    if (athlete.action) athlete.action = null;
  }

  private contactFeedback(side: Side, intent: ContactIntent) {
    const athlete = side === 'player' ? this.state.player : this.state.cpu;
    this.spawnBurst(
      athlete.x,
      0.58 - athlete.y * 0.2,
      intent === 'attack' ? 0xf6d365 : 0x70d7df,
      intent === 'attack' ? 36 : 22,
    );
  }

  private updateEffects(delta: number) {
    this.effects.clear();
    for (let index = this.ballTrail.length - 1; index >= 0; index -= 1) {
      const trail = this.ballTrail[index];
      if (!trail) continue;
      this.effects.fillStyle(0xf6d365, 0.04 + (this.ballTrail.length - index) * 0.02);
      this.effects.fillCircle(trail.x, trail.y, 4 + (this.ballTrail.length - index) * 1.5);
    }
    this.bursts = this.bursts
      .map((burst) => ({ ...burst, life: burst.life - delta, size: burst.size + delta * 0.035 }))
      .filter((burst) => burst.life > 0);
    for (const burst of this.bursts) {
      const alpha = Math.min(1, burst.life / 300);
      this.effects.lineStyle(3, burst.color, alpha);
      this.effects.strokeCircle(burst.x * GAME_WIDTH, burst.y * GAME_HEIGHT, burst.size);
    }
  }

  private spawnBurst(x: number, y: number, color: number, size: number) {
    this.bursts.push({ x, y, color, life: 300, size });
  }

  private finishPoint() {
    if (this.state.phase !== 'point') return;
    if (isMatchOver(this.state)) {
      const result = resultForState(this.state);
      this.state = { ...this.state, phase: 'result' };
      this.game.events.emit(GAME_EVENTS.result, result);
      this.emit({ type: 'match-complete', result });
      this.scene.start('result', { result });
      return;
    }
    this.state = advanceAfterPoint(this.state);
    this.pointClock = 0;
    this.serveClock = 0;
    this.previousPoint = {
      x: this.state.serveSide === 'player' ? PLAYER_BASELINE_X : CPU_BASELINE_X,
      y: SERVE_DEPTH,
      z: 0.1,
    };
    this.activeTrajectory = null;
    this.trajectoryClock = 0;
    this.trajectorySettled = false;
  }

  private drawCourtOverlay() {
    this.court.fillStyle(0x06121f, 0.12);
    this.court.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.court.fillStyle(0x081827, 0.42);
    this.court.fillRect(0, 338, GAME_WIDTH, 28);
    this.court.lineStyle(3, 0xfff4dc, 0.72);
    this.court.strokeLineShape(new Phaser.Geom.Line(60, 365, 1220, 365));
    this.court.strokeLineShape(new Phaser.Geom.Line(640, 365, 640, 694));
    this.court.fillStyle(0x172d45, 0.92);
    this.court.fillRect(632, 256, 16, 390);
    this.court.lineStyle(2, 0xf6d365, 0.2);
    for (let y = 404; y < 680; y += 48)
      this.court.strokeLineShape(new Phaser.Geom.Line(80, y, 1200, y));
  }

  private seedFromUrl() {
    const seed = Number(new URLSearchParams(window.location.search).get('seed'));
    return Number.isFinite(seed) ? seed : createGameRandom(Date.now())() * 0xffffffff;
  }

  private emit(event: GameEvent) {
    this.game.events.emit(GAME_EVENTS.event, event);
  }

  private emitState() {
    this.game.events.emit(GAME_EVENTS.state, this.state);
  }
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('result');
  }

  create(data: { result?: ReturnType<typeof resultForState> }) {
    this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'court-background')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    const veil = this.add.graphics();
    veil.fillStyle(0x06121f, 0.7);
    veil.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const result = data.result;
    this.add
      .text(GAME_WIDTH / 2, 220, result?.winner === 'player' ? 'COURT WON' : 'NEXT RALLY', {
        color: '#f6d365',
        fontFamily: 'monospace',
        fontSize: '58px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 330, `${result?.playerScore ?? 0}  :  ${result?.cpuScore ?? 0}`, {
        color: '#f3efe6',
        fontFamily: 'monospace',
        fontSize: '52px',
      })
      .setOrigin(0.5);
  }
}
