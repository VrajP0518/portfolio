export type ExperienceEntry = {
  role: string;
  organization: string;
  dateRange: string;
  summary: string;
  contributions: string[];
  technologies: string[];
  confidentiality?: 'sanitized';
};

export const experience: ExperienceEntry[] = [
  {
    role: 'Data Analyst (Co-op)',
    organization: 'Memofix',
    dateRange: 'May 2026 to Aug 2026',
    summary:
      'Building internal software and automation that make warehouse, shipping, and operational data easier to use.',
    contributions: [
      'Developed PHP reporting pages and backend scripts for operational workflows.',
      'Automated Excel reporting pipelines with Python, Power Automate, and Task Scheduler.',
      'Built validation logic, dashboard integrations, and reusable reporting components.',
    ],
    technologies: ['PHP', 'SQL Server', 'Python', 'JavaScript', 'Power Automate', 'Power BI'],
    confidentiality: 'sanitized',
  },
  {
    role: 'Volleyball Head Coach',
    organization: 'Markham Revolution Volleyball Club',
    dateRange: 'May 2024 to Present',
    summary:
      'Coaching competitive teams with an emphasis on technical growth, communication, and trust.',
    contributions: [
      'Lead skill development and team preparation in a competitive environment.',
      'Mentor players in leadership, collaboration, and personal growth.',
    ],
    technologies: ['Coaching', 'Leadership', 'Team development'],
  },
  {
    role: 'Sales Floor Associate & People Greeter',
    organization: 'Walmart',
    dateRange: 'Aug 2021 to Sep 2022',
    summary:
      'Supported customers and coordinated with associates in a fast-moving retail environment.',
    contributions: [
      'Handled product questions and inventory checks.',
      'Coordinated with associates to resolve customer needs efficiently.',
    ],
    technologies: ['Customer service', 'Operations', 'Teamwork'],
  },
];

export const education = {
  school: 'Toronto Metropolitan University',
  credential: 'Bachelor of Science in Computer Science, Co-op',
  dateRange: 'Expected Apr 2028',
  detail:
    'Coursework includes: data structures, software engineering, database ogranization, operating systems, machine learning, and artificial intelligence.',
} as const;
