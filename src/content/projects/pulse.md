---
title: 'PULSE'
shortTitle: 'PULSE'
summary: 'A Windows-first, local-first desktop app that turns Git activity and manually tracked AI coding sessions into useful developer analytics.'
description: 'PULSE scans local repositories, correlates Git activity with recorded AI-assisted sessions, and produces dashboards, diagnostics, and weekly recaps without requiring an account or uploading project data.'
year: '2026'
status: 'Active build'
featured: true
private: true
category: 'Desktop product · Developer analytics'
role: 'Creator · Product, desktop & data engineering'
responsibilities:
  - 'Designed the product model for repositories, activity, sessions, outcomes, and weekly recaps.'
  - 'Built the React interface and typed Tauri command boundary.'
  - 'Implemented local Git scanning, SQLite persistence, aggregation, and diagnostics in Rust.'
  - 'Prepared Windows installer packaging and a tag-driven build workflow.'
technologies:
  - 'Tauri 2'
  - 'Rust'
  - 'React'
  - 'TypeScript'
  - 'SQLite'
  - 'Git CLI'
  - 'Recharts'
  - 'GitHub Actions'
problem: 'Git contains useful evidence about how software changes, but it does not explain the working session around those changes. AI-tool dashboards add another partial view and can require uploading sensitive project activity.'
constraints:
  - "Repository paths, commit history, session notes, and imported provider data should remain on the user's machine."
  - 'Git histories vary dramatically in size and quality, and an individual repository scan can fail.'
  - 'Provider usage limits are not reliably available without cloud account access, so unavailable states must stay honest.'
solution: 'I built a native desktop app that discovers local repositories, scans bounded Git history, stores normalized activity in a local SQLite database, and correlates it with manually timed AI-assisted sessions. The interface turns those records into diagnostics and weekly recaps.'
architecture:
  - label: 'Local discovery'
    detail: 'A native folder picker and WalkDir find Git repositories without sending their locations elsewhere.'
  - label: 'Explainable scan'
    detail: 'The Rust layer uses the local Git CLI, exposes progress, and keeps partial failures isolated.'
  - label: 'Transactional store'
    detail: 'SQLite in WAL mode stores projects, commits, changes, sessions, imports, and materialized daily metrics.'
  - label: 'Product surfaces'
    detail: 'React views cover the dashboard, repository detail, sessions, PULSE Mini, settings, and Weekly Pulse.'
decisions:
  - title: 'Keep the privacy boundary local'
    detail: "The current app performs no direct vendor API or HTTP usage; repository and session data stay in the desktop app's local store."
  - title: 'Prefer explainable Git commands'
    detail: 'Using the installed Git CLI makes scanner behaviour inspectable, though it requires Git and a complete local clone.'
  - title: 'Bound early-stage scan cost'
    detail: 'Sequential scans and a recent-history cap keep progress understandable and failures isolated, trading away maximum throughput and complete history.'
functionality:
  - 'Native folder selection and recursive Git-repository discovery.'
  - 'Commit, file-change, language, branch, tag, and timeline analytics.'
  - 'Manual AI-session tracking with outcomes, notes, and Git correlation.'
  - 'Weekly recaps across repositories, languages, tools, and session outcomes.'
  - 'Repository diagnostics, partial-failure states, and direct-Git validation.'
  - 'Experimental local provider imports with validation and duplicate protection.'
challenges:
  - 'Correlating work by repository and time window without overstating attribution.'
  - 'Distinguishing absent provider information from a legitimate zero value.'
  - 'Delivering a mixed React, Rust, SQLite, and native Windows application.'
testing:
  - 'Strict TypeScript checking, Rust formatting, and clean-diff validation pass at v0.1.15.'
  - 'A documented manual checklist covers repository scans, sessions, recaps, Mini, providers, and settings.'
  - 'Automated product tests, CSP hardening, signed binaries, and final installer verification remain release-readiness work.'
outcome: 'Built a functional private alpha at v0.1.15 with local analytics, sessions, diagnostics, recaps, and Windows packaging foundations.'
lessons:
  - 'Trustworthy analytics need provenance and an explicit unavailable state.'
  - 'Local-first privacy simplifies the data boundary while limiting cloud-derived account insights.'
  - 'Diagnostics are a product feature when ingestion can fail for understandable environmental reasons.'
githubUrl: ''
liveUrl: ''
releaseUrl: ''
repositoryVisibility: 'private'
cover: 'pulse'
gallery:
  - title: 'Local activity pipeline'
    description: 'Repository discovery, Git scanning, transactional storage, and React views form one local data loop.'
    visual: 'system'
  - title: 'Session correlation'
    description: 'Timed sessions connect intent and outcome to commits and file changes inside a defined repository window.'
    visual: 'flow'
  - title: 'Honest diagnostics'
    description: 'Scan commands, imported counts, warnings, and unavailable provider states remain visible for review.'
    visual: 'detail'
accent: 'blue'
order: 1
---
