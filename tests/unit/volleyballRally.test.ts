import { describe, expect, it } from 'vitest';
import {
  BALL_NAMES,
  createRallySession,
  getBallProfile,
  getPointLabel,
  readRallySession,
  writeRallySession,
} from '../../src/lib/volleyballRally';

describe('volleyball rally session', () => {
  it('reads and writes session progress without inventing metrics', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const session = createRallySession();
    session.rallyNumber = 2;
    session.projectsOpened = 1;
    session.successfulServes = 2;
    session.ballIndex = 2;
    session.phase = 'complete';
    session.selectedProjectId = 'pulse';
    session.returnToRally = true;

    expect(writeRallySession(storage, session)).toBe(true);
    expect(readRallySession(storage)).toMatchObject(session);
  });

  it('falls back safely when storage is unavailable or malformed', () => {
    const brokenStorage = {
      getItem: () => '{not-json',
      setItem: () => {
        throw new Error('blocked');
      },
    };

    expect(readRallySession(brokenStorage).phase).toBe('ready');
    expect(writeRallySession(brokenStorage, createRallySession())).toBe(false);
  });

  it('keeps the existing three-ball order and subtle personalities', () => {
    expect(BALL_NAMES).toEqual(['Classic Mikasa', 'MVA200', 'Beach Pro']);
    expect(getBallProfile(0).flightScale).toBeGreaterThan(getBallProfile(1).flightScale);
    expect(getBallProfile(1).rotationScale).toBeGreaterThan(getBallProfile(0).rotationScale);
  });

  it('assigns concise point labels by serve type', () => {
    expect(getPointLabel('spin')).toBe('ACE');
    expect(getPointLabel('float')).toBe('KILL');
    expect(getPointLabel('none')).toBe('POINT');
  });
});
