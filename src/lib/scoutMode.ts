import type { CollectionEntry } from 'astro:content';

export type ScoutProject = CollectionEntry<'projects'>;
export type ScoutFilterKind = 'capability' | 'technology';

export interface ScoutFilter {
  key: string;
  label: string;
  kind: ScoutFilterKind;
  projectIds: string[];
}

export interface ScoutStrength {
  key: string;
  label: string;
  description: string;
  projectIds: string[];
}

export interface TechnologyFootprint {
  key: string;
  label: string;
  projectIds: string[];
}

interface CapabilityDefinition {
  key: string;
  label: string;
  all?: string[];
  any?: string[];
  category?: RegExp;
  role?: RegExp;
}

const capabilityDefinitions: CapabilityDefinition[] = [
  { key: 'react-typescript', label: 'React / TypeScript', all: ['react', 'typescript'] },
  { key: 'tauri-rust', label: 'Rust / Tauri', all: ['rust', 'tauri'] },
  { key: 'python', label: 'Python', any: ['python'] },
  {
    key: 'machine-learning',
    label: 'Machine learning',
    any: ['scikit-learn', 'pandas', 'polars', 'parquet'],
  },
  {
    key: 'data-pipelines',
    label: 'Data pipelines',
    any: ['parquet', 'sqlmodel', 'sqlite', 'sql server', 'pandas', 'polars'],
  },
  {
    key: 'apis-backend',
    label: 'APIs and backend',
    any: ['fastapi', 'php', 'sqlmodel', 'zod', 'node.js', 'postgresql'],
  },
  {
    key: 'desktop-applications',
    label: 'Desktop applications',
    any: ['tauri', 'rust', 'raylib', 'jolt physics'],
    category: /desktop/i,
  },
  {
    key: 'game-systems',
    label: 'Game systems & simulation',
    any: ['raylib', 'jolt physics', 'carla'],
    category: /game|simulation/i,
  },
  {
    key: 'automation',
    label: 'Automation',
    any: ['power automate', 'task scheduler', 'github actions'],
    category: /automation|workflow/i,
  },
  {
    key: 'product-design',
    label: 'Product design',
    role: /product|designer|creator/i,
  },
  { key: 'ci-cd', label: 'CI/CD', any: ['github actions'] },
  {
    key: 'internal-business-tools',
    label: 'Internal business tools',
    category: /internal|workflow|operations/i,
  },
];

function normalize(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/\b\d+(?:\.\d+)*\b/g, '')
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeScoutLabel(value: string) {
  return normalize(value);
}

export function slugifyScoutValue(value: string) {
  return normalize(value).replace(/\s+/g, '-');
}

function projectTechnologyKeys(project: ScoutProject) {
  return project.data.technologies.map(normalize);
}

function matchesCapability(project: ScoutProject, definition: CapabilityDefinition) {
  const technologies = projectTechnologyKeys(project);
  const hasAll =
    definition.all?.every((value) => technologies.some((tech) => tech.includes(value))) ?? true;
  const hasAny =
    definition.any?.some((value) => technologies.some((tech) => tech.includes(value))) ?? false;
  const categoryMatches = definition.category?.test(project.data.category) ?? false;
  const roleMatches = definition.role?.test(project.data.role) ?? false;
  const hasOptionalMatch =
    definition.any !== undefined ||
    definition.category !== undefined ||
    definition.role !== undefined
      ? hasAny || categoryMatches || roleMatches
      : true;
  return hasAll && hasOptionalMatch;
}

export function getScoutFilters(projects: ScoutProject[]) {
  const filters: ScoutFilter[] = [];

  for (const definition of capabilityDefinitions) {
    const matchingProjects = projects
      .filter((project) => matchesCapability(project, definition))
      .map((project) => project.id);
    if (matchingProjects.length > 0) {
      filters.push({ ...definition, kind: 'capability', projectIds: matchingProjects });
    }
  }

  const technologyMap = new Map<string, { label: string; projectIds: string[] }>();
  for (const project of projects) {
    for (const technology of project.data.technologies) {
      const key = slugifyScoutValue(technology);
      const current = technologyMap.get(key) ?? { label: technology, projectIds: [] };
      if (!current.projectIds.includes(project.id)) current.projectIds.push(project.id);
      technologyMap.set(key, current);
    }
  }

  for (const [key, value] of technologyMap) {
    if (filters.some((filter) => filter.key === key)) continue;
    filters.push({ key, label: value.label, kind: 'technology', projectIds: value.projectIds });
  }

  return filters.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'capability' ? -1 : 1;
    return a.label.localeCompare(b.label);
  });
}

export function getProjectFilterKeys(project: ScoutProject, filters = getScoutFilters([project])) {
  return filters
    .filter((filter) => filter.projectIds.includes(project.id))
    .map((filter) => filter.key);
}

export function filterScoutProjects(
  projects: ScoutProject[],
  selectedSkills: string[],
  filters = getScoutFilters(projects),
) {
  const validSkills = selectedSkills.filter((skill) =>
    filters.some((filter) => filter.key === skill),
  );
  if (validSkills.length === 0) return projects;
  return projects.filter((project) =>
    validSkills.every((skill) =>
      filters.find((filter) => filter.key === skill)?.projectIds.includes(project.id),
    ),
  );
}

export function parseScoutSkills(search: string, filters: ScoutFilter[]) {
  const known = new Set(filters.map((filter) => filter.key));
  return [
    ...new Set(
      (new URLSearchParams(search).get('skills') ?? '')
        .split(',')
        .map((skill) => slugifyScoutValue(skill))
        .filter((skill) => known.has(skill)),
    ),
  ];
}

export function serializeScoutSkills(skills: string[]) {
  return [...new Set(skills.map(slugifyScoutValue).filter(Boolean))].sort().join(',');
}

export function toggleScoutComparison(selected: string[], projectId: string, limit = 2) {
  if (selected.includes(projectId)) return selected.filter((id) => id !== projectId);
  if (selected.length >= limit) return selected;
  return [...selected, projectId];
}

export function getScoutStrengths(projects: ScoutProject[]): ScoutStrength[] {
  const ids = new Set(projects.map((project) => project.id));
  const definitions = [
    {
      key: 'product-development',
      label: 'Product-minded development',
      description: 'Builds interfaces around messy workflows and bounded data.',
      projectIds: ['pulse', 'groovy', 'quantumbyte'],
    },
    {
      key: 'desktop-web',
      label: 'Desktop & web applications',
      description:
        'Works across native desktop shells, responsive web products, and typed interfaces.',
      projectIds: ['pulse', 'linelens-sports', 'rocketvolley', 'groovy'],
    },
    {
      key: 'machine-learning-data',
      label: 'Machine learning & data workflows',
      description: 'Keeps ingestion, modelling, evaluation, replay, and provenance visible.',
      projectIds: ['linelens-sports', 'autodrive'],
    },
    {
      key: 'automation-operations',
      label: 'Automation & operational tooling',
      description: 'Reduces repetitive work with validation, reporting, and repeatable scripts.',
      projectIds: ['enterprise-operations-platform', 'autodrive'],
    },
  ];
  return definitions.map((definition) => ({
    ...definition,
    projectIds: definition.projectIds.filter((id) => ids.has(id)),
  }));
}

export function getTechnologyFootprint(projects: ScoutProject[]): TechnologyFootprint[] {
  const map = new Map<string, TechnologyFootprint>();
  for (const project of projects) {
    for (const technology of project.data.technologies) {
      const key = slugifyScoutValue(technology);
      const current = map.get(key) ?? { key, label: technology, projectIds: [] };
      if (!current.projectIds.includes(project.id)) current.projectIds.push(project.id);
      map.set(key, current);
    }
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export function getScoutPlatform(project: ScoutProject) {
  return project.data.category.split('·')[0]?.trim() || project.data.category;
}

export function getScoutHighlights(project: ScoutProject) {
  return project.data.responsibilities.slice(0, 3);
}

export { capabilityDefinitions };
