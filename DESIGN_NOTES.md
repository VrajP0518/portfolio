# Design Notes — The Rally

## Concept

The portfolio is designed as a premium editorial match programme for a software builder, not a sports website. Recruiters first see Vraj's name, role, value proposition, and selected work. Volleyball appears afterward as a personal design logic: court lines become layout guides, project numbers resemble a restrained scoreboard, and one interactive ball supplies the memorable gesture.

The central idea is **make the next touch useful**. In the site, that translates to clear handoffs between problem, decision, implementation, evidence, and outcome.

## Reference synthesis

The design research drew principles—not layouts or source code—from:

- [GPT-5.6 Luna](https://highsierraloft.github.io/coca-cola-zero-landing-pages/gpt-56-luna/): editorial scale, asymmetry, and varied section rhythm.
- [Lei Singha](https://leisingha.dev/): one contained signature interaction beside direct project storytelling.
- [Brittany Chiang](https://brittanychiang.com/): recruiter-friendly information hierarchy and visible technical proof.
- [Bruno Simon](https://bruno-simon.com/): a coherent interaction metaphor, reduced here to one lightweight object.
- [Rauno Freiberg](https://rauno.me/) and [Devouring Details](https://devouringdetails.com/): tactile restraint, believable feedback, and respect for motionless states.
- [Lee Robinson](https://leerob.com/): concise navigation and readable technical content.

No reference's branding, copy, layout, mascot, interaction model, or source code was copied.

## Visual system

- Foundation: graphite `#07111b` and raised navy `#0e1a26`.
- Type: warm paper `#f3efe6` and muted steel `#a8b3be`.
- Interaction: court blue `#4e8bff`.
- Decisive actions and section markers: match yellow `#f6d365`.
- Rare contrast: coral `#ee6a5c`.
- Typography: locally bundled Space Grotesk Variable for display and Manrope Variable for body copy.
- Geometry: a twelve-column-feeling shell, one-pixel court lines, large editorial titles, and compact monospaced metadata.

Project layouts deliberately vary between left/right and wide compositions so the home page does not become a repeated card grid. Case studies return to a stable reading structure because recruiters scan them for the same evidence each time.

## Volleyball interaction

The hero uses three supplied volleyball images as optimized WebP variants. Their baked checkerboard backgrounds are hidden with a tightly cropped circular presentation, while shadow and depth are handled separately in CSS.

- A tap performs a low-spin float serve and always moves to Selected Work.
- Holding and moving in consistent circles rotates the ball under the pointer. Rotation count, angular speed, and directional consistency combine into serve strength.
- Releasing a valid spin launches the ball over the illustrated net. Stronger serves land progressively farther down the page at meaningful content boundaries.
- A new, non-repeating ball variant appears after every serve.
- The destination observes the landing as a receive; the hero keeps a small rally status so returning to the ball reads “Rally received · serve again.”
- Left or Right Arrow builds keyboard spin; Enter serves. Enter or Space without charge performs a float serve.
- The normal Selected Work button is always present; the ball is never required navigation.
- Pointer parallax is event-driven rather than a continuous JavaScript loop.
- Hidden tabs pause active Web Animations.
- `prefers-reduced-motion` keeps the same gesture and destination logic, removes flight motion, and immediately reveals the target section.
- No audio, WebGL, Three.js, preloader, custom cursor, or scroll hijacking is used.

## Project imagery

LineLens uses optimized screenshots verified from its public repository. Other projects had no safe, current screenshots, so they use labelled conceptual system maps. These visuals describe architecture without masquerading as product UI.

Each conceptual image includes an explicit “Not a product screenshot” caption. Private case studies also show a public-safe notice and omit source buttons.

## Accessibility and resilience

- Semantic landmarks and heading order.
- Skip link and visible focus rings.
- Keyboard-accessible sticky navigation and mobile menu with Escape handling.
- Minimum-sized interactive targets.
- Warm-on-dark color contrast chosen for WCAG AA readability.
- Decorative court geometry hidden from assistive technology.
- Descriptive screenshot alt text; conceptual SVGs include titles and descriptions.
- Responsive layouts designed from 360px mobile through large desktop widths.
- Static HTML content is never hidden until JavaScript runs.

## Performance choices

- Static Astro output and no application backend.
- Client JavaScript only for navigation, email copying, active sections, and the volleyball.
- No framework island, animation library, analytics script, or third-party font request.
- Locally bundled variable fonts.
- SVG conceptual art and a generated social card.
- Three 640×640 hero-ball WebP assets total roughly 135 KB; the multi-megabyte source PNGs remain in `Docs` only.
- Real screenshots resized to 1600×900 WebP and lazy-loaded.
- Explicit image dimensions to prevent layout shift.

## Content rules

The work is the proof. The site intentionally avoids skill percentages, fake statistics, testimonials, vague superlatives, and links to destinations that do not exist. Technical limitations—private source, demo data, pending deployment, or future ML work—are stated where they matter.
