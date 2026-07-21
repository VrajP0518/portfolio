# Vraj Patel — Personal Portfolio

A production-ready Astro portfolio built around **The Rally**: a recruiter-first editorial design with a restrained volleyball identity. The site presents Vraj's work across desktop software, sports analytics, simulation, developer tools, and operational automation.

## What is included

- Responsive home, projects, about/experience, contact, and 404 pages.
- Five typed project case studies with build-time content validation.
- A lightweight volleyball serve interaction with three visual variants, touch/pointer spin detection, strength-based page travel, keyboard controls, reduced motion, and a receive state that closes the rally loop.
- Court//Break, a separate seeded 1v1 pixel-art volleyball game at `/game`, with its own shell, Phaser runtime, physics, assets, HUD, and test surface. See [GAME_DESIGN.md](GAME_DESIGN.md).
- Real LineLens screenshots plus clearly labelled conceptual artwork where screenshots are unavailable.
- Central profile, experience, navigation, skills, and project content.
- Canonical, Open Graph, Twitter card, sitemap, robots, web manifest, favicon, and structured data.
- GitHub Pages deployment workflow and Vercel-compatible static output.
- Unit, link, and Playwright browser tests.

## Local development

Requirements: Node.js 22 or newer and npm.

```powershell
npm install
npm run dev
```

Open `http://localhost:4321`.

Useful commands:

```powershell
npm run format:check
npm run lint
npm run check
npm test
npm run build
npm run check:links
npm run test:e2e
```

`npm run validate` runs formatting, linting, unit tests, the production build, and the generated-site link check. Playwright is separate because it launches Chromium. Install its browser once with `npx playwright install chromium`.

## Project structure

```text
src/
  components/             Reusable UI and interactions
  content/projects/       One Markdown file per project
  data/                   Profile, experience, capabilities, navigation
  layouts/                Shared metadata and page shell
  pages/                  Static routes and project case-study route
  styles/                 Global design system
public/
  game/                   Court//Break sprites and layered background
  projects/               Optimized project screenshots
  resume/                 Public résumé PDF
  volleyballs/            Optimized hero-ball variants sourced from Docs
scripts/                  Social image, image optimization, link checking
tests/                    Vitest and Playwright coverage
```

## Adding a project

Adding a normal project does not require editing page components.

1. Copy an existing file in `src/content/projects/` and give it a URL-safe filename such as `my-new-project.md`.
2. Replace every frontmatter value with grounded project information.
3. Set a unique positive `order`.
4. Use `cover: 'generic'` for the built-in neutral project artwork, or reuse an existing cover treatment.
5. Leave `githubUrl`, `liveUrl`, and `releaseUrl` as empty strings when a real destination does not exist. Empty links are not rendered.
6. Use `private: true` and `repositoryVisibility: 'private'` or `'not published'` for unpublished work.
7. Run `npm run check` and `npm run build`. The schema in `src/content.config.ts` rejects missing or invalid fields.

Optional real screenshots can be prepared with:

```powershell
npm run optimize:image -- "path\to\source.png" "public\projects\project-slug\screen.webp"
```

Then add `image` and meaningful `imageAlt` values to a gallery item. Without an image, the site renders a labelled conceptual diagram.

## Personal information to review manually

The supplied résumé and links were used, so these are configured rather than fake placeholders. Review them before the first public deployment:

| Information                                                          | Edit here                                         | Current state                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| Name, headline, biography, email, Toronto location, GitHub, LinkedIn | `src/data/profile.ts`                             | Configured from the supplied sources                                 |
| Availability statement                                               | `src/data/profile.ts`                             | Intentionally blank and hidden                                       |
| Roles, dates, contributions, education                               | `src/data/experience.ts`                          | Seeded from the supplied résumé; re-check dates over time            |
| Capabilities and technology groups                                   | `src/data/capabilities.ts`                        | Editable evidence-based summary                                      |
| Main case studies, links, status, and copy                           | `src/content/projects/*.md`                       | Grounded from public or local project sources                        |
| Smaller public projects                                              | `src/data/moreWork.ts`                            | GitHub links currently configured                                    |
| Résumé shown on the website                                          | `public/resume/Vraj-Patel-Resume.pdf`             | Current supplied PDF is copied here                                  |
| Source résumé                                                        | `Docs/Vraj Patel - Resume.pdf`                    | Keep this in sync with the public copy                               |
| Project screenshots                                                  | `public/projects/` and each project Markdown file | LineLens is real; other projects use conceptual diagrams             |
| Social sharing card                                                  | `public/social-card.png`                          | Generated; rerun `npm run generate:social` after changing its script |

To replace the résumé from PowerShell:

```powershell
Copy-Item -LiteralPath "Docs\Vraj Patel - Resume.pdf" -Destination "public\resume\Vraj-Patel-Resume.pdf" -Force
```

Important current project-link state:

- LineLens has verified public source and release links.
- PULSE, AutoDrive, and SyntaxSprint are unpublished, so their link fields are intentionally empty.
- Enterprise Operations Platform is a sanitized private-work overview and must not receive internal URLs, screenshots, customer data, credentials, or proprietary rules.

## Environment variables

No secrets or runtime environment variables are required.

```text
PUBLIC_SITE_URL=https://vrajp0518.github.io
BASE_PATH=/portfolio
```

`PUBLIC_SITE_URL` is the canonical origin. `BASE_PATH` is `/portfolio` only for repository-subpath hosting. Leave `BASE_PATH` empty for local development, Vercel, or a custom root domain. See `.env.example`.

## Deploy to GitHub Pages

The remote repository is `VrajP0518/portfolio`, and `.github/workflows/deploy.yml` is already configured for its `/portfolio` base path.

1. Commit and push the project to `main` or `master`.
2. In GitHub, open **Settings → Pages**.
3. Set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and confirm “Quality and deploy to GitHub Pages” passes.
5. After the first successful deployment, visit `https://vrajp0518.github.io/portfolio/`.

Do not advertise that URL until the first workflow finishes successfully.

## Deploy to Vercel

1. Import `VrajP0518/portfolio` into Vercel.
2. Keep the detected framework as Astro.
3. Use `npm run build` and output directory `dist` if Vercel does not detect them automatically.
4. Leave `BASE_PATH` empty.
5. Set `PUBLIC_SITE_URL` to the final Vercel or custom-domain origin and redeploy so canonical metadata is correct.

No Astro server adapter is required because every route is statically generated.

## Add a custom domain later

1. Configure the domain in GitHub Pages or Vercel.
2. Add a `public/CNAME` file containing only the hostname when using GitHub Pages.
3. Change `PUBLIC_SITE_URL` to the custom origin.
4. Remove `/portfolio` from the GitHub workflow's `BASE_PATH` value.
5. Configure the DNS records requested by the host and rebuild.

## Content and privacy rules

- Never invent user counts, performance claims, testimonials, employers, or awards.
- Do not expose employer-confidential information in the operations case study.
- Label seeded, demo, conceptual, and unavailable information honestly.
- Publish project buttons only when the destination exists.
- Keep the phone number from the résumé private unless Vraj explicitly decides otherwise.

See [DESIGN_NOTES.md](DESIGN_NOTES.md) for the visual and interaction rationale.
