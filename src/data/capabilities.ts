export const recruiterSummary = [
  {
    index: '01',
    title: 'Product-minded development',
    description: 'I connect technical choices to the person using the product.',
  },
  {
    index: '02',
    title: 'Desktop & web applications',
    description: 'From local-first tools and native games to responsive web experiences.',
  },
  {
    index: '03',
    title: 'Machine learning & data',
    description: 'Careful pipelines, leakage-aware evaluation, and understandable outputs.',
  },
  {
    index: '04',
    title: 'Operational automation',
    description: 'Turning repetitive work and scattered data into reliable workflows.',
  },
] as const;

export const capabilityGroups = [
  {
    title: 'Product & application development',
    description:
      'Scoping, interaction design, implementation, and delivery across a complete product surface.',
    technologies: ['TypeScript', 'JavaScript', 'Python', 'C++', 'Java'],
  },
  {
    title: 'Frontend engineering',
    description:
      'Accessible, responsive interfaces with clear information architecture and motion that shows state changes.',
    technologies: ['React', 'Astro', 'HTML', 'CSS', 'PWA'],
  },
  {
    title: 'Backend & APIs',
    description: 'Practical services, integrations, data access, and reporting logic.',
    technologies: ['Node.js', 'PHP', 'FastAPI', 'SQL'],
  },
  {
    title: 'Desktop & native systems',
    description:
      'Local-first application workflows, game runtimes, native packaging, and OS-aware delivery.',
    technologies: ['Tauri', 'Rust', 'C++', 'raylib', 'SQLite'],
  },
  {
    title: 'Machine learning & data',
    description:
      'Data ingestion, feature engineering, backtesting, calibration, and useful reporting.',
    technologies: ['pandas', 'scikit-learn', 'SQL Server', 'PostgreSQL', 'MongoDB'],
  },
  {
    title: 'Automation & delivery',
    description:
      'Repeatable pipelines, validation, continuous integration, and maintainable handoffs.',
    technologies: ['Git', 'GitHub Actions', 'CMake', 'Power Automate', 'Linux'],
  },
] as const;
