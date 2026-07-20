import Phaser from 'phaser';
import { applyCpuDecision, chooseCpuDecision } from './ai';
import {
  advanceAfterPoint,
  applyContact,
  createMatchState,
  isMatchOver,
  randomForState,
  resultForState,
  tickMatch,
} from './matchLogic';
import {
  clampCourtX,
  isFloorContact,
  isNetCollision,
  isOutOfBounds,
  launchBall,
  projectCourtPoint,
  stepBall,
} from './physics';
import { createGameRandom } from './random';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type ContactIntent,
  type GameEvent,
  type MatchState,
  type Side,
} from './types';

export const GAME_EVENTS = {
  start: 'volleyball:start',
  state: 'volleyball:state',
  event: 'volleyball:event',
  result: 'volleyball:result',
} as const;

export interface GameAssets {
  athletes: string;
  volleyball: string;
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
    this.load.spritesheet('athletes', this.assets.athletes, {
      frameWidth: 256,
      frameHeight: 512,
    });
    this.load.image('volleyball', this.assets.volleyball);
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
    this.drawBackdrop();
    this.add
      .text(GAME_WIDTH / 2, 180, 'COURT//BREAK', {
        color: '#f6d365',
        fontFamily: 'monospace',
        fontSize: '64px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 260, 'PIXEL BEACH VOLLEYBALL', {
        color: '#d5e5ff',
        fontFamily: 'monospace',
        fontSize: '20px',
        letterSpacing: 4,
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 480, 'Press SPACE or use the Start Match button', {
        color: '#a7b5c7',
        fontFamily: 'monospace',
        fontSize: '18px',
      })
      .setOrigin(0.5);
    this.game.events.emit('volleyball:title-ready');
  }

  private drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x081421, 0x081421, 0x112e45, 0x112e45, 1);
    graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    graphics.fillStyle(0x162f45, 1);
    graphics.fillRect(0, 360, GAME_WIDTH, 360);
    graphics.fillStyle(0xf6d365, 0.16);
    graphics.fillCircle(1040, 128, 72);
    graphics.fillStyle(0xff8a65, 0.16);
    graphics.fillCircle(210, 170, 120);
  }
}

export class MatchScene extends Phaser.Scene {
  private state: MatchState = createMatchState();
  private player!: Phaser.GameObjects.Sprite;
  private cpu!: Phaser.GameObjects.Sprite;
  private ball!: Phaser.GameObjects.Image;
  private court!: Phaser.GameObjects.Graphics;
  private keys!: Record<
    'a' | 'd' | 'w' | 'space' | 'shift' | 'escape' | 'm',
    Phaser.Input.Keyboard.Key
  >;
  private cpuClock = 0;
  private pointClock = 0;
  private phaseBeforePause: MatchState['phase'] | null = null;
  private previousPoint = { x: 0.24, y: 0.58, z: 0.1 };
  private readonly reducedMotion: boolean;

  constructor(reducedMotion = false) {
    super('match');
    this.reducedMotion = reducedMotion;
  }

  create() {
    this.state = createMatchState(this.seedFromUrl());
    this.court = this.add.graphics();
    this.drawCourt();
    this.player = this.add.sprite(260, 480, 'athletes', 0).setScale(0.42).setOrigin(0.5, 1);
    this.cpu = this.add
      .sprite(1020, 480, 'athletes', 4)
      .setScale(0.42)
      .setFlipX(true)
      .setOrigin(0.5, 1);
    this.ball = this.add.image(310, 380, 'volleyball').setScale(0.07);
    this.keys = {
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      escape: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      m: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M),
    };
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button === 2) this.tryPlayerContact('pass');
      if (pointer.button === 0)
        this.tryPlayerContact(this.keys.shift.isDown ? 'special' : 'attack');
    });
    this.emitState();
  }

  update(_time: number, delta: number) {
    if (this.state.phase === 'paused' || this.state.phase === 'result') return;
    this.state = tickMatch(this.state, delta);
    this.handleInput(delta);
    this.updateCpu(delta);
    this.updateBall(delta);
    if (this.state.phase.startsWith('cpu-') || this.state.phase === 'player-attack') {
      this.cpuClock += delta;
      if (this.cpuClock > (this.reducedMotion ? 280 : 520)) this.performCpuContact();
    }
    if (this.state.phase === 'point') {
      this.pointClock += delta;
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

  handleAction(action: 'serve' | 'pass' | 'set' | 'attack' | 'special') {
    this.tryPlayerContact(action);
  }

  private handleInput(delta: number) {
    const speed = delta * 0.00032;
    if (this.keys.a.isDown) this.state.player.x = clampCourtX(this.state.player.x - speed, 'left');
    if (this.keys.d.isDown) this.state.player.x = clampCourtX(this.state.player.x + speed, 'left');
    if (Phaser.Input.Keyboard.JustDown(this.keys.w) && this.state.player.y === 0)
      this.state.player.vy = 1.15;
    if (Phaser.Input.Keyboard.JustDown(this.keys.space)) this.tryPlayerContact('serve');
    this.state.player.y = Math.max(0, this.state.player.y + this.state.player.vy * (delta / 1000));
    this.state.player.vy -= delta * 0.003;
    if (this.state.player.y === 0) this.state.player.vy = 0;
  }

  private tryPlayerContact(intent: ContactIntent) {
    if (
      this.state.phase === 'paused' ||
      this.state.phase === 'point' ||
      this.state.phase === 'result'
    )
      return;
    const special = intent === 'special';
    const expected =
      this.state.phase === 'serve'
        ? 'serve'
        : this.state.phase === 'player-receive'
          ? 'pass'
          : this.state.phase === 'player-set'
            ? 'set'
            : 'attack';
    const contextual =
      intent === 'pass' && this.state.phase === 'player-set'
        ? 'set'
        : intent === 'attack' && this.state.phase === 'player-receive'
          ? 'block'
          : intent;
    const actual = special ? 'special' : contextual;
    if (
      actual !== expected &&
      !(special && this.state.phase === 'player-attack') &&
      !(actual === 'block' && this.state.phase === 'player-receive')
    )
      return;
    if (special && this.state.specialMeter < 100) return;
    const random = randomForState(this.state);
    const roll = this.state.rally === 1 ? 0.9 : random();
    const next = applyContact(this.state, 'player', actual, roll, special);
    if (next === this.state) return;
    this.state = next;
    this.launchForPhase('player', actual);
    this.emit({
      type: 'contact',
      side: 'player',
      intent: actual,
      quality: next.contactQuality ?? 'clean',
    });
    this.cpuClock = 0;
  }

  private performCpuContact() {
    const decision = chooseCpuDecision(this.state, randomForState(this.state));
    const next = applyCpuDecision(this.state, decision);
    if (next === this.state) return;
    this.state = next;
    if (decision.intent) this.launchForPhase('cpu', decision.intent);
    this.cpuClock = 0;
    if (decision.intent)
      this.emit({
        type: 'contact',
        side: 'cpu',
        intent: decision.intent,
        quality: next.contactQuality ?? 'clean',
      });
  }

  private launchForPhase(side: Side, intent: ContactIntent) {
    const from =
      side === 'player'
        ? { x: this.state.player.x, y: 0.58, z: 0.18 }
        : { x: this.state.cpu.x, y: 0.58, z: 0.18 };
    const to =
      side === 'player'
        ? intent === 'serve'
          ? { x: 0.74, y: 0.56, z: 0.14 }
          : intent === 'pass'
            ? { x: this.state.player.x + 0.1, y: 0.45, z: 0.3 }
            : { x: 0.7, y: intent === 'set' ? 0.25 : 0.62, z: intent === 'set' ? 0.7 : 0.08 }
        : intent === 'pass'
          ? { x: this.state.cpu.x - 0.1, y: 0.45, z: 0.3 }
          : { x: 0.3, y: intent === 'set' ? 0.25 : 0.62, z: intent === 'set' ? 0.7 : 0.08 };
    this.previousPoint = { ...from };
    this.state = {
      ...this.state,
      ball: launchBall(this.state.ball, from, to, intent, intent === 'special' ? 1.4 : 1),
    };
  }

  private updateCpu(delta: number) {
    const target = this.state.phase.startsWith('cpu-')
      ? clampCourtX(this.state.ball.x, 'right')
      : this.state.phase === 'player-attack'
        ? 0.56
        : 0.8;
    this.state.cpu.x += (target - this.state.cpu.x) * Math.min(1, delta * 0.006);
    this.cpu.setFrame(
      this.state.cpuState === 'block'
        ? 7
        : this.state.cpuState === 'attack'
          ? 6
          : this.state.cpuState === 'move'
            ? 5
            : 4,
    );
  }

  private updateBall(delta: number) {
    const nextBall = stepBall(this.state.ball, delta);
    const current = { x: nextBall.x, y: nextBall.y, z: nextBall.z };
    if (isNetCollision(this.previousPoint, current) && current.z < 0.2) {
      this.state = { ...this.state, ball: nextBall, lastFault: 'net-hit' };
    }
    if (isFloorContact(current) || isOutOfBounds(current)) {
      this.state = { ...this.state, ball: nextBall };
    } else {
      this.state = { ...this.state, ball: nextBall };
    }
    this.previousPoint = current;
    const projected = projectCourtPoint(current);
    this.ball.setPosition(projected.x, projected.y).setScale(0.055 * projected.scale);
    this.player.setPosition(this.state.player.x * GAME_WIDTH, 520 - this.state.player.y * 120);
    this.cpu.setPosition(this.state.cpu.x * GAME_WIDTH, 520 - this.state.cpu.y * 120);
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
  }

  private drawCourt() {
    this.court.fillGradientStyle(0x091827, 0x102e45, 0x0a1724, 0x08111d, 1);
    this.court.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.court.fillStyle(0xe8b76d, 1);
    this.court.fillRect(60, 360, 1160, 310);
    this.court.fillStyle(0x5db8c5, 1);
    this.court.fillRect(0, 340, GAME_WIDTH, 26);
    this.court.fillStyle(0xf6d365, 0.18);
    this.court.fillCircle(1060, 118, 66);
    this.court.lineStyle(5, 0xfff4dc, 0.72);
    this.court.strokeLineShape(new Phaser.Geom.Line(60, 360, 1220, 360));
    this.court.strokeLineShape(new Phaser.Geom.Line(640, 340, 640, 670));
    this.court.fillStyle(0x172d45, 0.95);
    this.court.fillRect(630, 260, 20, 360);
    this.court.lineStyle(3, 0xf6d365, 0.32);
    for (let y = 400; y < 660; y += 52)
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
