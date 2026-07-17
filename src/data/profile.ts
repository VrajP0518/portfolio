import { withBase } from '@/lib/paths';

export const profile = {
  name: 'Vraj Patel',
  initials: 'VP',
  role: 'Software Developer & Product Builder',
  eyebrow: 'Vraj Patel — Software Developer & Product Builder',
  headline: 'I build software that makes complicated work feel simple.',
  introduction:
    'I design and build polished desktop apps, data products, machine-learning systems, internal tools, and web experiences.',
  shortBio:
    'Computer science student and software developer in Toronto, turning unclear workflows into useful, understandable products.',
  email: 'vrajp0518@gmail.com',
  location: 'Toronto, Canada',
  timezone: 'Eastern Time (ET)',
  availability: '',
  github: 'https://github.com/VrajP0518',
  linkedin: 'https://www.linkedin.com/in/vraj-patel-883636288/',
  resumePath: '/resume/Vraj-Patel-Resume.pdf',
  socialImagePath: '/social-card.png',
} as const;

export const profileLinks = {
  email: `mailto:${profile.email}`,
  github: profile.github,
  linkedin: profile.linkedin,
  get resume() {
    return withBase(profile.resumePath);
  },
} as const;

export const siteMeta = {
  title: `${profile.name} — ${profile.role}`,
  description:
    'Portfolio of Vraj Patel, a Toronto software developer building desktop applications, web products, machine-learning systems, and operational tools.',
  language: 'en-CA',
  themeColor: '#0a1118',
  keywords: [
    'Vraj Patel',
    'software developer',
    'Toronto developer',
    'desktop applications',
    'machine learning',
    'product engineering',
  ],
} as const;
