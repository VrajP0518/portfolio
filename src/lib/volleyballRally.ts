export type RallyPhase = 'ready' | 'receive' | 'set' | 'attack' | 'complete';
export type ServeType = 'float' | 'spin' | 'none';

export interface RallyProgressionStep {
  index: number;
  action: 'serve' | 'pass' | 'set' | 'hit' | 'point';
  label: string;
  section: string;
  anchor: string;
}

export const RALLY_PROGRESSION: readonly RallyProgressionStep[] = [
  { index: 1, action: 'serve', label: 'Serve', section: 'Intro', anchor: '#summary' },
  { index: 2, action: 'pass', label: 'Pass', section: 'Strengths', anchor: '#capabilities' },
  { index: 3, action: 'set', label: 'Set', section: 'Selected Work', anchor: '#work' },
  {
    index: 4,
    action: 'hit',
    label: 'Hit',
    section: 'Featured Project',
    anchor: '#work [data-project-card]',
  },
  {
    index: 5,
    action: 'point',
    label: 'Rally won',
    section: 'Contact / Continue',
    anchor: '#contact',
  },
];

export function getRallyProgressionStep(unlocked: number) {
  return RALLY_PROGRESSION[Math.max(0, Math.min(RALLY_PROGRESSION.length, unlocked)) - 1];
}

export interface RallySession {
  rallyNumber: number;
  projectsOpened: number;
  successfulServes: number;
  ballIndex: number;
  selectedProjectId: string;
  phase: RallyPhase;
  serveType: ServeType;
  pointLabel: string;
  returnToRally: boolean;
  rallyMode: boolean;
}

export interface RallyStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const RALLY_STORAGE_KEY = 'vraj-portfolio-volleyball-rally';
export const BALL_NAMES = ['Classic Mikasa', 'MVA200', 'Beach Pro'] as const;

const defaultSession = (): RallySession => ({
  rallyNumber: 0,
  projectsOpened: 0,
  successfulServes: 0,
  ballIndex: 0,
  selectedProjectId: '',
  phase: 'ready',
  serveType: 'none',
  pointLabel: '',
  returnToRally: false,
  rallyMode: true,
});

function finiteInteger(value: unknown, fallback: number, minimum = 0) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(minimum, Math.round(value))
    : fallback;
}

export function createRallySession(): RallySession {
  return defaultSession();
}

export function readRallySession(storage?: RallyStorage | null): RallySession {
  const fallback = defaultSession();
  if (!storage) return fallback;

  try {
    const parsed: unknown = JSON.parse(storage.getItem(RALLY_STORAGE_KEY) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return fallback;
    const record = parsed as Partial<RallySession>;
    const phase: RallyPhase =
      record.phase === 'receive' ||
      record.phase === 'set' ||
      record.phase === 'attack' ||
      record.phase === 'complete'
        ? record.phase
        : 'ready';
    const serveType: ServeType =
      record.serveType === 'float' || record.serveType === 'spin' ? record.serveType : 'none';

    return {
      rallyNumber: finiteInteger(record.rallyNumber, 0),
      projectsOpened: finiteInteger(record.projectsOpened, 0),
      successfulServes: finiteInteger(record.successfulServes, 0),
      ballIndex: finiteInteger(record.ballIndex, 0) % BALL_NAMES.length,
      selectedProjectId:
        typeof record.selectedProjectId === 'string' ? record.selectedProjectId : '',
      phase,
      serveType,
      pointLabel: typeof record.pointLabel === 'string' ? record.pointLabel : '',
      returnToRally: record.returnToRally === true,
      rallyMode: record.rallyMode !== false,
    };
  } catch {
    return fallback;
  }
}

export function writeRallySession(storage: RallyStorage | null | undefined, session: RallySession) {
  if (!storage) return false;
  try {
    storage.setItem(RALLY_STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function getPointLabel(serveType: ServeType) {
  if (serveType === 'spin') return 'ACE';
  if (serveType === 'float') return 'KILL';
  return 'POINT';
}

export function getBallProfile(index: number) {
  const normalized = ((index % BALL_NAMES.length) + BALL_NAMES.length) % BALL_NAMES.length;
  return [
    { flightScale: 1.08, rotationScale: 0.88, attackScale: 1.08 },
    { flightScale: 0.96, rotationScale: 1.14, attackScale: 0.88 },
    { flightScale: 1.04, rotationScale: 0.98, attackScale: 1.04 },
  ][normalized]!;
}
