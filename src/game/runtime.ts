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
  type MatchResult,
  type MatchState,
} from './types';

export interface GameRuntime {
  destroy: () => void;
  start: () => void;
  pause: () => void;
  mute: () => void;
}

export function mountVolleyballGame(root: HTMLElement): GameRuntime {
  const mount = root.querySelector<HTMLElement>('[data-game-mount]');
  if (!mount) throw new Error('Game mount element is missing.');
  const preventContextMenu = (event: MouseEvent) => event.preventDefault();
  mount.addEventListener('contextmenu', preventContextMenu);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
        athletes: withBase('/game/assets/athletes.png'),
        volleyball: withBase('/images/volleyballs/ball-1-transparent.webp'),
      }),
      TitleScene,
      new MatchScene(reducedMotion),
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
      game.scene.start('match');
      root.querySelector<HTMLElement>('[data-game-result]')?.setAttribute('hidden', '');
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
  const onRootClick = (event: Event) => {
    if ((event.target as HTMLElement | null)?.closest('[data-game-start]')) start();
  };
  const onWindowKeydown = (event: KeyboardEvent) => {
    if (!game.scene.isActive('match')) return;
    const match = game.scene.getScene('match') as MatchScene | undefined;
    if (!match) return;
    if (event.code === 'Space') {
      event.preventDefault();
      match.handleAction('serve');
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
  root.querySelector('[data-game-start]')?.addEventListener('click', onStart);
  root.querySelector('[data-game-pause]')?.addEventListener('click', onPause);
  root.querySelector('[data-game-mute]')?.addEventListener('click', onMute);
  root.addEventListener('click', onRootClick);
  window.addEventListener('keydown', onWindowKeydown);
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
      root.removeEventListener('click', onRootClick);
      mount.removeEventListener('contextmenu', preventContextMenu);
      window.removeEventListener('keydown', onWindowKeydown);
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
  root.querySelector<HTMLElement>('[data-game-status]')!.textContent = statusForState(state);
  root
    .querySelector<HTMLElement>('[data-game-meter]')
    ?.style.setProperty('--meter', `${state.specialMeter}%`);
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

function statusForState(state: MatchState) {
  if (state.phase === 'paused') return 'Match paused. Press Resume or Escape.';
  if (state.phase === 'serve') return 'Serve to start the rally. Press Space.';
  if (state.phase === 'player-receive') return 'Right-click to pass the return.';
  if (state.phase === 'player-set') return 'Right-click to set the attack.';
  if (state.phase === 'player-attack') return 'Left-click to spike. Hold Shift for a special shot.';
  if (state.phase.startsWith('cpu-')) return 'Read the machine contact.';
  if (state.phase === 'point') return 'Point resolved. Resetting the court.';
  return 'The court is ready.';
}
