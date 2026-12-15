Add a new file icon to vscode-icons.

The user will provide the icon name and the file extensions/filenames it should
match.

## Steps:

1. **Research**: Search the web for the tool/technology to understand what file
   extensions and config filenames it uses. Also look for official brand colors
   and logo design.

2. **Check for duplicates**: Search `src/iconsManifest/supportedExtensions.ts`
   to make sure this icon doesn’t already exist.

3. **Create SVG**: The user should ideally provide an SVG icon file. If they
   haven’t, ask them if they’d like to provide one. If they want you to generate
   it, create an SVG at `icons/file_type_{name}.svg` with `viewBox="0 0 32 32"`
   keeping visible artwork at least 2px from every edge (see `AGENTS.md`).
   **Warn them that AI-generated SVGs are approximate** and may need manual
   refinement to match official branding. Try to match the official branding as
   closely as possible.

4. **Add configuration**: Add an entry to `extensions.supported` in
   `src/iconsManifest/supportedExtensions.ts` following the ASCII code-point and
   property ordering rules in `AGENTS.md` (enforced by ESLint `perfectionist`).
   Use the correct pattern:
   - For file extensions (no leading dot):
     ```typescript
     { icon: 'name', extensions: ['ext'] }
     ```
   - For filenames:
     ```typescript
     { icon: 'name', extensions: ['.configrc'], filename: true }
     ```
   - For language IDs: Add to `languages` in `src/iconsManifest/languages.ts`
     first, then:
     ```typescript
     { icon: 'name', languages: [languages.langName] }
     ```

5. **Optimize & validate**:
   - `npm run optimize-icon ./icons/file_type_{name}.svg`
   - `npm run lint:svgo ./icons/file_type_{name}.svg`
   - `npm run lint:svg ./icons/file_type_{name}.svg`
   - `npx eslint --fix src/iconsManifest/supportedExtensions.ts` (and
     `languages.ts` if modified)
   - `npx prettier --write src/iconsManifest/supportedExtensions.ts` (and
     `languages.ts` if modified)
   - `npm test`

6. **Report**: Show the user what was created and which files were modified.

User input: $ARGUMENTS
