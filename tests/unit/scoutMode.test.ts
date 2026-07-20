import { describe, expect, it } from 'vitest';
import {
  filterScoutProjects,
  getScoutFilters,
  getTechnologyFootprint,
  parseScoutSkills,
  serializeScoutSkills,
  toggleScoutComparison,
  type ScoutProject,
} from '../../src/lib/scoutMode';

function project(
  id: string,
  technologies: string[],
  category = 'Web product',
  role = 'Product engineer',
) {
  return {
    id,
    data: { technologies, category, role },
  } as unknown as ScoutProject;
}

describe('Scout Mode selectors', () => {
  const projects = [
    project(
      'pulse',
      ['Tauri 2', 'Rust', 'React', 'TypeScript', 'GitHub Actions'],
      'Desktop product',
    ),
    project('linelens', ['Python', 'pandas', 'scikit-learn', 'Tauri 2'], 'Desktop product'),
    project('ops', ['PHP', 'Python', 'Power Automate'], 'Internal software · Workflow automation'),
  ];

  it('normalizes capability filters from project technologies', () => {
    const filters = getScoutFilters(projects);
    expect(filters.find((filter) => filter.key === 'tauri-rust')?.projectIds).toEqual(['pulse']);
    expect(filters.find((filter) => filter.key === 'machine-learning')?.projectIds).toEqual([
      'linelens',
    ]);
  });

  it('supports multiple filters with an intersection and empty results', () => {
    const filters = getScoutFilters(projects);
    expect(
      filterScoutProjects(projects, ['python', 'machine-learning'], filters).map(
        (entry) => entry.id,
      ),
    ).toEqual(['linelens']);
    expect(filterScoutProjects(projects, ['tauri-rust', 'python'], filters)).toEqual([]);
  });

  it('parses and serializes shareable query filters', () => {
    const filters = getScoutFilters(projects);
    expect(parseScoutSkills('?skills=python,tauri-rust,unknown', filters)).toEqual([
      'python',
      'tauri-rust',
    ]);
    expect(serializeScoutSkills(['tauri-rust', 'python', 'python'])).toBe('python,tauri-rust');
  });

  it('limits comparisons to two projects and supports removal', () => {
    expect(toggleScoutComparison([], 'pulse')).toEqual(['pulse']);
    expect(toggleScoutComparison(['pulse'], 'linelens')).toEqual(['pulse', 'linelens']);
    expect(toggleScoutComparison(['pulse', 'linelens'], 'ops')).toEqual(['pulse', 'linelens']);
    expect(toggleScoutComparison(['pulse', 'linelens'], 'pulse')).toEqual(['linelens']);
  });

  it('maps technologies back to their evidence projects', () => {
    const footprint = getTechnologyFootprint(projects);
    expect(footprint.find((entry) => entry.key === 'python')?.projectIds).toEqual([
      'linelens',
      'ops',
    ]);
  });
});
