# AGENTS.md - AI Agent Instructions for vscode-icons

## Project Overview

vscode-icons is a VS Code (and Zed editor) extension providing file and folder
icons. The primary contribution type is adding new icons or extending existing
icon associations.

## Quick Reference

| Task                           | Files to Change                                                                                                  |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| New file icon                  | `icons/file_type_{name}.svg` + `src/iconsManifest/supportedExtensions.ts`                                        |
| New folder icon                | `icons/folder_type_{name}.svg` + `icons/folder_type_{name}_opened.svg` + `src/iconsManifest/supportedFolders.ts` |
| New language ID                | `src/iconsManifest/languages.ts` + `src/iconsManifest/supportedExtensions.ts`                                    |
| Add extension to existing icon | `src/iconsManifest/supportedExtensions.ts` (modify existing entry)                                               |

## Tech Stack

- **Language**: TypeScript (ES6/CommonJS)
- **DI**: inversify
- **Tests**: Mocha + Chai + Sinon
- **Bundler**: Webpack
- **Formatting**: Prettier
- **JS/TS Linting**: ESLint (with `eslint-plugin-perfectionist`)
- **Markdown Linting**: remark
- **SVG Linting**: SVGLint
- **SVG Optimization**: SVGO
- **Node**: >= 22.18.0

## Setup & Verification

```bash
npm install                               # Install dependencies
npm test                                  # Runs tests (compiles and validates all icon entries)
npm run compile:dev                       # Compile TypeScript (development mode; also bundles NLS files)
npm run build:dev                         # Generate icon manifests package (development mode)
```

For targeted checks on files you changed (preferred over running `npm run check`
on the entire repo, because `postcheck` checks every `**/*.svg` file):

```bash
npm run optimize-icon ./icons/<file>.svg  # Optimize a single SVG with SVGO
npm run lint:svgo ./icons/<file>.svg      # Verify SVG optimization (compiles tsconfig.build.json first)
npm run lint:svg ./icons/<file>.svg       # Validate SVG rules with SVGLint
npx eslint --fix <files>                  # Lint and auto-fix specific JS/TS files
npx prettier --write <files>              # Format specific files
npx remark <files> --quiet --output       # Lint and fix specific Markdown files
```

`npm run check` runs the full pipeline across the repo:

```bash
npm run format         # Prettier fix (precheck)
npm run lint           # ESLint fix
npm run lint:md        # remark fix
npm run lint:svgo      # SVGO optimization check on **/*.svg (postcheck)
npm run lint:svg       # SVGLint check on **/*.svg (postcheck)
```

Note: `compile:dev` / `build:dev` run `bundle:dev`, which generates
`package.nls*.json` and `lang.nls.bundle.json`.

## Code Style

- Single quotes, trailing commas (`all`), arrow parens `avoid`,
  `proseWrap: always`
- Default Prettier line width (80 characters; no `printWidth` override)
- Interfaces use PascalCase without a prefix (e.g., `FileExtension`)
- Explicit member accessibility (`public`/`private`/`protected`; constructors
  use `no-public`)
- Explicit return types on functions/methods in `.ts` files (except `*.test.ts`)
- Use `function` declarations for top-level functions (no arrow functions)
- Imports ordered by `import-x/order` with top-level `type` imports first
  (`consistent-type-imports`)
- No `console.log` (use `console.info` or `console.error`)
- **Icon manifest sorting (`eslint-plugin-perfectionist`)**:
  - `supported` arrays in `supportedExtensions.ts` / `supportedFolders.ts` and
    keys in `languages.ts` are sorted in **ASCII code-point order**
    (case-sensitive, e.g., `al` < `al_dal`, `c3` < `c_al`).
  - Properties inside each `supported` entry must follow this exact order:
    `icon`, `extensions`, `filenamesGlob`, `extensionsGlob`, `filename`,
    `languages`, `light`, `disabled`.
  - Run `npx eslint --fix` on the edited file to normalize ordering.
- Pre-commit hooks enforce Prettier, ESLint, remark (`**/*.md`), and SVGLint
  (`**/*.svg`) via `lint-staged`. `lint:svgo` is not in pre-commit; it runs in
  CI and `npm run check`.

## Project Structure

```
icons/                              # SVG icon files
src/
  iconsManifest/
    supportedExtensions.ts          # File icon definitions (`extensions.supported`)
    supportedFolders.ts             # Folder icon definitions (`extensions.supported`)
    languages.ts                    # Language ID mappings (`languages`)
    manifestBuilder.ts              # Builds VSCode + Zed + API manifests
    iconsGenerator.ts               # Orchestrates manifest generation
    customsMerger.ts                # Merges user customizations
  types/
    vsicons.ts                      # FileExtension, FolderExtension, Language interfaces
    enums.ts                        # FileFormat enum (svg, png)
test/                               # Test files (mirrors src/)
  iconsManifest/
    specsExtensions.test.ts         # Validates all file icon entries
    specsFolders.test.ts            # Validates all folder icon entries
```

## Adding a File Icon

1. Create SVG icon at `icons/file_type_{name}.svg`.

2. Add entry to `extensions.supported` in
   `src/iconsManifest/supportedExtensions.ts` in **ASCII code-point order** with
   keys ordered per the ESLint rule:

   ```typescript
   // By filename (e.g., config files):
   { icon: 'name', extensions: ['.configrc'], filename: true },

   // By file extension (NO leading dot):
   { icon: 'name', extensions: ['ext1', 'ext2'] },

   // By language ID:
   { icon: 'name', languages: [languages.langName] },

   // With filename glob combinations:
   {
     icon: 'name',
     extensions: ['.babelrc'],
     filenamesGlob: ['.babelrc', 'babel.config'],
     extensionsGlob: ['js', 'cjs', 'mjs', 'json'],
     filename: true,
   },
   ```

3. If using language IDs, add to `languages` in `src/iconsManifest/languages.ts`
   (see below).

4. Optional: Create `icons/file_type_light_{name}.svg` if setting `light: true`.

5. Optimize and validate the SVG(s) (`optimize-icon`, `lint:svgo`, `lint:svg`)
   and run `npm test`.

## Adding a Folder Icon

1. Create TWO SVG icons (or generate them from an existing file icon with
   [folder-icon-maker](https://github.com/vscode-icons/folder-icon-maker),
   [web app](https://vscode-icons.github.io/folder-icon-maker/)):
   - `icons/folder_type_{name}.svg` (collapsed)
   - `icons/folder_type_{name}_opened.svg` (expanded)

2. Add entry to `extensions.supported` in
   `src/iconsManifest/supportedFolders.ts` in **ASCII code-point order**:

   ```typescript
   { icon: 'name', extensions: ['foldername', '.foldername'] },
   ```

3. Optional: Create light variants `folder_type_light_{name}.svg` +
   `folder_type_light_{name}_opened.svg`.

4. Optimize and validate the SVGs (`optimize-icon`, `lint:svgo`, `lint:svg`) and
   run `npm test`.

## Adding a Language Association

Add to `languages` in `src/iconsManifest/languages.ts` in **ASCII code-point
order**:

```typescript
langName: { ids: 'vscode-language-id', knownExtensions: ['ext'] },
// or multiple IDs:
langName: { ids: ['vscode-language-id'], knownExtensions: ['ext'] },
```

Then reference it in `supportedExtensions.ts` via
`languages: [languages.langName]`.

## Key Interfaces

From `src/types/vsicons.ts` (user-customization fields like `overrides`,
`extends`, and `useBundledIcon` are omitted here):

```typescript
interface FileExtension {
  icon: string; // Maps to file_type_{icon}.svg
  extensions?: string[]; // File extensions or filenames
  format?: FileFormat | string; // Default is FileFormat.svg or 'svg'
  filename?: boolean; // true = extensions are full filenames
  languages?: Language[]; // VS Code language associations
  light?: boolean; // Requires file_type_light_{icon}.svg
  disabled?: boolean; // Hidden by default
  filenamesGlob?: string[]; // Glob filename patterns
  extensionsGlob?: string[]; // Glob extension patterns
}

interface FolderExtension {
  icon: string; // Maps to folder_type_{icon}.svg
  extensions?: string[]; // Folder names to match
  format?: FileFormat | string; // Default is FileFormat.svg or 'svg'
  light?: boolean; // Requires light theme variants
  disabled?: boolean; // Hidden by default
}

interface Language {
  ids: string | string[]; // VS Code language ID(s)
  knownExtensions?: string[]; // For Zed editor
  knownFilenames?: string[]; // For Zed editor
}
```

## Validation Rules & Common Mistakes

`npm test` automatically validates:

- Every icon entry has its SVG file(s) in `icons/` (including `_opened.svg` for
  folders, and `file_type_light_{icon}.svg` for files when `light: true`)
- No duplicate exact declarations or same-`icon` entries with differing
  `extensions`
- No leading dots on `extensions` when `filename` is not `true`
- No empty `extensions`, `languages`, `filenamesGlob`, or `extensionsGlob`
  arrays (omit the property instead)
- Entries without `extensions` provide `languages` or glob alternatives when
  `filename` or `light` is set (and always include at least one property besides
  `icon`)

**Always run `npm test` before submitting changes.**

## SVG Icon Optimization & Linting

Keep visible SVG artwork at least 2px from every edge, except the left edge of
folder icons; `npm run lint:svg` enforces this margin.

Folder type icons, default folder icons, and default root folder icons must
begin with the corresponding paths from `icons/default_folder.svg` or
`icons/default_folder_opened.svg` (colors may differ), followed by the overlay
artwork. The opened and closed folder shapes must have equal top, right, and
bottom margins, and their overlays must be identical, including their colors and
position (enforced by `.svglintrc.mjs`: max 28×23px, top 6–20px, right 2–4px,
bottom 2–6px). The shape and margin checks compare the linted file with its
corresponding default folder shape; the overlay check compares both variants.
The overlay check skips missing counterparts; tests verify icon files for
supported folder entries.

```bash
npm run optimize-icon ./icons/<filename>.svg
npm run lint:svgo ./icons/<filename>.svg
npm run lint:svg ./icons/<filename>.svg
```

## Commit Convention

Use conventional commits with scope:

```
feat(icon): add support for parcel
feat(folder): add cargo folder icon
fix(icon): correct extension for typescript
chore(version): bump to 12.17.0
```

## PR Convention

- Reference the issue: `Fixes #IssueNumber`
- PR title: short description with conventional commit prefix
- For folder icon PRs, use `.github/PULL_REQUEST_TEMPLATE/folder_icon.md`
  (indicates whether `folder-icon-maker` was used and any custom settings)
- Icon SVGs must pass `lint:svgo` and `lint:svg`
- The CI will automatically generate icon preview images for SVG changes
