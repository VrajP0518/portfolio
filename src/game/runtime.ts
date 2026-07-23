import Phaser from 'phaser';
import { withBase } from '@/lib/paths';
import {
  BootScene,
  GAME_EVENTS,
  MatchScene,
  PreloadScene,
  ResultScene,
  TitleScene,
} from './scenes';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  type GameEvent,
  type GameDifficulty,
  type MatchResult,
  type MatchState,
} from './types';
import { attackTimingFor } from './physics';

export interface GameRuntime {
  destroy: () => void;
  start: () => void;
  pause: () => void;
  mute: () => void;
}

export function mountVolleyballGame(root: HTMLElement): GameRuntime {
  const mount = root.querySelector<HTMLElement>('[data-game-mount]');
  if (!mount) throw new Error('Game mount element is missing.');
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent: mount,
    backgroundColor: '#081421',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    render: { antialias: false, roundPixels: true },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    scene: [
      BootScene,
      new PreloadScene({
        athletes: withBase('/game/assets/athletes-v2.png'),
        volleyball: withBase('/images/volleyballs/ball-1-transparent.webp'),
        background: withBase('/game/assets/court-background.webp'),
      }),
      TitleScene,
      new MatchScene(),
      ResultScene,
    ],
  });

  const stateListener = (state: MatchState) => {
    root.dispatchEvent(new CustomEvent('volleyball-game-state', { detail: state }));
    updateHud(root, state);
  };
  const eventListener = (event: GameEvent) => {
    root.dispatchEvent(new CustomEvent('volleyball-game-event', { detail: event }));
    if (event.type === 'match-complete') updateResult(root, event.result);
  };
  const resultListener = (result: MatchResult) => updateResult(root, result);
  game.events.on(GAME_EVENTS.state, stateListener);
  game.events.on(GAME_EVENTS.event, eventListener);
  game.events.on(GAME_EVENTS.result, resultListener);

  let startRequested = false;
  let difficulty: GameDifficulty = 'normal';
  let startTimer = 0;
  const start = () => {
    startRequested = true;
    if (game.scene.isActive('match')) return;
    if (!game.textures.exists('athletes')) {
      if (!startTimer)
        startTimer = window.setTimeout(() => {
          startTimer = 0;
          start();
        }, 50);
      return;
    }
    if (game.scene.isActive('title') || game.scene.getScene('match')) {
      startRequested = false;
      root.querySelector<HTMLElement>('[data-game-result]')?.setAttribute('hidden', '');
      if (game.scene.isActive('result')) game.scene.stop('result');
      game.scene.start('match', { difficulty });
      mount.focus();
    }
  };
  game.events.on('volleyball:title-ready', () => {
    if (startRequested) start();
  });
  const pause = () => (game.scene.getScene('match') as MatchScene | undefined)?.pauseMatch();
  const mute = () => (game.scene.getScene('match') as MatchScene | undefined)?.toggleMute();
  const onStart = () => start();
  const onPause = () => pause();
  const onMute = () => mute();
  const onDifficulty = () => {
    difficulty = difficulty === 'normal' ? 'practice' : 'normal';
    root.querySelector<HTMLElement>('[data-game-difficulty]')!.textContent =
      difficulty === 'practice' ? 'Practice: on' : 'Practice: off';
  };
  const onRootClick = (event: Event) => {
    if ((event.target as HTMLElement | null)?.closest('[data-game-start]')) start();
  };
  const onWindowKeydown = (event: KeyboardEvent) => {
    if (!game.scene.isActive('match')) return;
    const match = game.scene.getScene('match') as MatchScene | undefined;
    if (!match) return;
    if (event.code === 'Space') {
      event.preventDefault();
      match.handleSpaceDown();
    }
    if (event.code === 'Enter') {
      event.preventDefault();
      match.handleAction('context');
    }
    if (event.code === 'Escape') {
      event.preventDefault();
      match.pauseMatch();
    }
    if (event.code === 'KeyM') {
      event.preventDefault();
      match.toggleMute();
    }
  };
  const onWindowKeyup = (event: KeyboardEvent) => {
    if (event.code !== 'Space' || !game.scene.isActive('match')) return;
    event.preventDefault();
    (game.scene.getScene('match') as MatchScene | undefined)?.handleSpaceUp();
  };
  root.querySelector('[data-game-start]')?.addEventListener('click', onStart);
  root.querySelector('[data-game-pause]')?.addEventListener('click', onPause);
  root.querySelector('[data-game-mute]')?.addEventListener('click', onMute);
  root.querySelector('[data-game-difficulty]')?.addEventListener('click', onDifficulty);
  root.addEventListener('click', onRootClick);
  window.addEventListener('keydown', onWindowKeydown);
  window.addEventListener('keyup', onWindowKeyup);
  const onTitleKeydown = (event: KeyboardEvent) => {
    if (event.code === 'Space' && (game.scene.isActive('title') || game.scene.isActive('result'))) {
      event.preventDefault();
      start();
    }
  };
  window.addEventListener('keydown', onTitleKeydown);

  return {
    start,
    pause,
    mute,
    destroy: () => {
      game.events.off(GAME_EVENTS.state, stateListener);
      game.events.off(GAME_EVENTS.event, eventListener);
      game.events.off(GAME_EVENTS.result, resultListener);
      root.querySelector('[data-game-start]')?.removeEventListener('click', onStart);
      root.querySelector('[data-game-pause]')?.removeEventListener('click', onPause);
      root.querySelector('[data-game-mute]')?.removeEventListener('click', onMute);
      root.querySelector('[data-game-difficulty]')?.removeEventListener('click', onDifficulty);
      root.removeEventListener('click', onRootClick);
      window.removeEventListener('keydown', onWindowKeydown);
      window.removeEventListener('keyup', onWindowKeyup);
      window.removeEventListener('keydown', onTitleKeydown);
      if (startTimer) window.clearTimeout(startTimer);
      game.destroy(true);
    },
  };
}

function updateHud(root: HTMLElement, state: MatchState) {
  root.querySelector<HTMLElement>('[data-game-player-score]')!.textContent = String(
    state.playerScore,
  );
  root.querySelector<HTMLElement>('[data-game-cpu-score]')!.textContent = String(state.cpuScore);
  root.querySelector<HTMLElement>('[data-game-rally]')!.textContent = `Rally ${state.rally}`;
  root.querySelector<HTMLElement>('[data-game-phase]')!.textContent = labelForPhase(state.phase);
  root.querySelector<HTMLElement>('[data-game-touch]')!.textContent = touchForState(state);
  root.querySelector<HTMLElement>('[data-game-timing]')!.textContent = timingForState(state);
  root.querySelector<HTMLElement>('[data-game-status]')!.textContent = statusForState(state);
  root.toggleAttribute('data-game-precision', state.attackCharge.active);
  root
    .querySelector<HTMLElement>('[data-game-meter]')
    ?.style.setProperty('--meter', `${state.attackCharge.percent}%`);
  root.querySelector<HTMLElement>('[data-game-power]')!.textContent =
    `${Math.round(state.attackCharge.percent)}% ${state.attackCharge.band}`;
  root.querySelector<HTMLElement>('[data-game-power-guide]')!.textContent = state.attackCharge
    .active
    ? 'PRECISION MODE · time slowed · release when the ring is cyan'
    : state.phase === 'player-set'
      ? 'Shift: direct attack now · Space: set near net'
      : 'Sweet spot 36 to 75% · release Shift to attack';
  root.querySelector<HTMLElement>('[data-game-contact]')!.textContent = state.contactQuality
    ? `Contact ${state.contactQuality}`
    : 'Contact window ready';
  root.querySelector<HTMLElement>('[data-game-fault]')!.textContent = state.lastFault
    ? state.lastFault.replaceAll('-', ' ')
    : state.lastOutcome === 'in-play'
      ? 'Rally live'
      : `Ball ${state.lastOutcome}`;
  root.querySelector<HTMLElement>('[data-game-mute]')!.textContent = state.muted
    ? 'Sound off'
    : 'Sound on';
  root.toggleAttribute('data-game-paused', state.phase === 'paused');
}

function updateResult(root: HTMLElement, result: MatchResult) {
  const resultPanel = root.querySelector<HTMLElement>('[data-game-result]');
  if (!resultPanel) return;
  resultPanel.hidden = false;
  resultPanel.querySelector<HTMLElement>('[data-game-result-title]')!.textContent =
    result.winner === 'player' ? 'Court won' : result.winner === 'cpu' ? 'Next rally' : 'Dead heat';
  resultPanel.querySelector<HTMLElement>('[data-game-result-score]')!.textContent =
    `${result.playerScore} : ${result.cpuScore}`;
}

function labelForPhase(phase: MatchState['phase']) {
  return phase.replaceAll('-', ' ');
}

function touchForState(state: MatchState) {
  if (state.phase === 'serve') return 'Touch 0 / 3 · serve';
  if (state.phase === 'player-receive') return 'Touch 1 / 3 · dig / pass';
  if (state.phase === 'player-set') return 'Touch 2 / 3 · set or direct attack';
  if (state.phase === 'player-attack') return 'Touch 3 / 3 · spike';
  if (state.phase.startsWith('cpu-')) return 'CPU transition: read the next touch';
  return 'Rally transition';
}

function timingForState(state: MatchState) {
  if (state.phase !== 'player-set' && state.phase !== 'player-attack')
    return 'Timing: jump into the attack window';
  if (state.attackCharge.active && state.player.y <= 0.04)
    return 'PRECISION MODE: jump now · time slows in the air';
  if (state.player.y <= 0.04) return 'Timing: jump first';
  const timing = attackTimingFor(state.ball, state.player);
  if (timing === 'sweet-spot') return 'PRECISION MODE: RELEASE SHIFT NOW';
  if (timing === 'early') return 'Timing: early · let the ball drop';
  if (timing === 'late') return 'Timing: late · release now or reset';
  return 'Timing: move under the ball';
}

function statusForState(state: MatchState) {
  if (state.phase === 'paused') return 'Match paused. Press Resume or Escape.';
  if (state.attackCharge.active)
    return 'Precision mode is slowing the rally. Jump, watch the ring, then release Shift when it turns cyan.';
  if (state.phase === 'serve' && state.serveSide === 'cpu')
    return 'Machine serves next. Get ready to receive. The rally starts shortly.';
  if (state.phase === 'serve')
    return 'Serve from the baseline. Movement is locked until you start the rally.';
  if (state.phase === 'player-receive')
    return 'Move under the ball. Space digs high toward the setting pocket.';
  if (state.phase === 'player-set')
    return 'Move near the net: Space self-sets, or hold Shift to attack the second ball.';
  if (state.phase === 'player-attack')
    return 'Jump for a clean spike. Hold Shift, then release inside the sweet spot.';
  if (state.phase.startsWith('cpu-')) return 'Read the machine contact.';
  if (state.phase === 'point') return 'Point resolved. Resetting the court.';
  return 'The court is ready.';
}
