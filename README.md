# NgxErrorStack Workspace 🏗️

Welcome to the monorepo workspace for **ngx-error-stack**. This repository contains the core library, its schematics, and the official Astro/Starlight documentation site.

---

## 📁 Project Structure

*   **[`projects/ngx-error-stack/`](./projects/ngx-error-stack/)** - The core Angular library source code.
*   **[`projects/ngx-error-stack/schematics/`](./projects/ngx-error-stack/schematics/)** - Angular CLI schematics to automate library setup (`ng add`) and generate the AI agent `SKILL.md`.
*   **[`projects/docs/`](./projects/docs/)** - Official documentation site built with Astro + Starlight, available at [ngx-error-stack-docs.wanderlee.site](https://ngx-error-stack-docs.wanderlee.site/).

---

## 🚀 Quick Start for Contributors

To set up the workspace locally, follow these steps:

### 1. Install Dependencies
This project uses **npm** as its package manager:
```bash
npm install
```

### 2. Quick Development Commands
Run these commands from the root directory:

| Task | Command | Description |
| ---- | ------- | ----------- |
| **Start Docs** | `npm start` | Launches the local Astro dev server for the documentation site. |
| **Build Library** | `npm run build` | Compiles the library and its schematics into `dist/ngx-error-stack/`. |
| **Build Docs** | `npm run docs:build` | Builds the static documentation site into `projects/docs/dist/`. |
| **Run Tests** | `npm run test:all` | Runs the library and schematics test suites. |
| **Pack** | `npm run pack` | Builds the library and creates the npm tarball. |
| **Release** | `npm run release` | Bumps the version, updates `CHANGELOG.md` and creates the release tag. |

---

## 🤝 Contribution Guidelines

We use conventional commits and structured branching to keep the history clean.

### Commit Messages
Please follow the **Conventional Commits** specification (e.g., `feat(lib): add support for custom live region` or `fix(schematics): resolve config paths`).

### Development Workflow
1. Fork the repository and create your feature branch (`git checkout -b feature/my-new-feature`).
2. Implement your changes. Make sure to run `npm run test:all` to verify that everything builds and passes.
3. Commit your changes using conventional commits, push to your fork, and open a Pull Request.

---

For technical details on how to use the library in your own project, please refer to the **[Library README](./projects/ngx-error-stack/README.md)**.
