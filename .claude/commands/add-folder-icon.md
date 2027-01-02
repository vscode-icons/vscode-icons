Add a new folder icon to vscode-icons.

The user will provide the folder icon name and the folder names it should match.

## Steps:

1. **Research**: Search the web for the tool/technology to understand what
   folder names it uses and its official branding/colors.

2. **Check for duplicates**: Search `src/iconsManifest/supportedFolders.ts` to
   make sure this icon doesn’t already exist.

3. **Create SVGs**: The user should ideally provide SVG icon files. If an
   existing file icon exists, suggest generating both variants with
   [folder-icon-maker](https://github.com/vscode-icons/folder-icon-maker)
   ([web app](https://vscode-icons.github.io/folder-icon-maker/)). If they want
   you to generate them instead, create TWO SVG icon files with
   `viewBox="0 0 32 32"` following the folder rules in `AGENTS.md` (begin with
   the paths from `icons/default_folder.svg` /
   `icons/default_folder_opened.svg`, equal top, right, and bottom margins,
   identical overlay artwork/colors/position, and 2px edge margin except on the
   left edge). **Warn them that AI-generated SVGs are approximate** and may need
   manual refinement to match official branding:
   - `icons/folder_type_{name}.svg` (collapsed state)
   - `icons/folder_type_{name}_opened.svg` (expanded state)

4. **Add configuration**: Add an entry to `extensions.supported` in
   `src/iconsManifest/supportedFolders.ts` following the ASCII code-point and
   property ordering rules in `AGENTS.md` (enforced by ESLint `perfectionist`):

   ```typescript
   { icon: 'name', extensions: ['foldername', '.foldername'] },
   ```

5. **Optimize & validate**:
   - `npm run optimize-icon ./icons/folder_type_{name}.svg` and
     `./icons/folder_type_{name}_opened.svg`
   - `npm run lint:svgo ./icons/folder_type_{name}.svg ./icons/folder_type_{name}_opened.svg`
   - `npm run lint:svg ./icons/folder_type_{name}.svg ./icons/folder_type_{name}_opened.svg`
   - `npx eslint --fix src/iconsManifest/supportedFolders.ts`
   - `npx prettier --write src/iconsManifest/supportedFolders.ts`
   - `npm test`

6. **Report**: Show the user what was created and which files were modified.

User input: $ARGUMENTS
