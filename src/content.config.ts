import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { promises as fs } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { parse } = require('yaml') as typeof import('yaml');

const linkSchema = z.union([z.url(), z.literal('')]);

const projectSchema = z.object({
  title: z.string().min(2),
  shortTitle: z.string().min(2),
  summary: z.string().min(20),
  description: z.string().min(40),
  year: z.string(),
  status: z.enum([
    'Shipped',
    'Active build',
    'In development',
    'Deployment-ready',
    'Private work',
    'Archived',
  ]),
  featured: z.boolean(),
  private: z.boolean(),
  category: z.string(),
  role: z.string(),
  responsibilities: z.array(z.string()).min(1),
  technologies: z.array(z.string()).min(1),
  problem: z.string().min(40),
  constraints: z.array(z.string()).min(1),
  solution: z.string().min(40),
  architecture: z.array(
    z.object({
      label: z.string(),
      detail: z.string(),
    }),
  ),
  decisions: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
    }),
  ),
  functionality: z.array(z.string()).min(1),
  challenges: z.array(z.string()).min(1),
  testing: z.array(z.string()).min(1),
  outcome: z.string().min(30),
  lessons: z.array(z.string()).min(1),
  githubUrl: linkSchema.default(''),
  liveUrl: linkSchema.default(''),
  releaseUrl: linkSchema.default(''),
  repositoryVisibility: z.enum(['public', 'private', 'not published']),
  cover: z.enum(['pulse', 'linelens', 'autodrive', 'syntaxsprint', 'operations', 'generic']),
  coverImage: z.string().default(''),
  gallery: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      visual: z.enum(['system', 'flow', 'detail']),
      image: z.string().default(''),
      imageAlt: z.string().default(''),
    }),
  ),
  accent: z.enum(['blue', 'yellow', 'cyan', 'coral', 'slate']),
  order: z.number().int().positive(),
});

async function loadProjectFiles() {
  const directory = fileURLToPath(new URL('./content/projects/', import.meta.url));
  const filenames = (await fs.readdir(directory)).filter((filename) => extname(filename) === '.md');

  return Promise.all(
    filenames.map(async (filename) => {
      const source = await fs.readFile(
        new URL(`./content/projects/${filename}`, import.meta.url),
        'utf8',
      );
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
      if (!frontmatter?.[1]) throw new Error(`Project ${filename} is missing YAML frontmatter.`);

      return {
        id: basename(filename, '.md'),
        ...parse(frontmatter[1]),
      };
    }),
  );
}

const projects = defineCollection({
  // A small native loader avoids a current Vite 8/CommonJS runner issue on
  // Windows while preserving one typed Markdown file per project.
  loader: loadProjectFiles,
  schema: projectSchema,
});

export const collections = { projects };
