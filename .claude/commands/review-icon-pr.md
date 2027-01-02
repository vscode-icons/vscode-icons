Review an icon contribution PR for vscode-icons.

The user will provide a PR number or URL.

## Steps:

1. **Fetch PR details**: Use `gh pr view` and `gh pr diff` to understand the
   changes.

2. **Check icon naming**: Verify SVG files follow naming convention:
   - File icons: `file_type_{name}.svg`
   - Folder icons: `folder_type_{name}.svg` and `folder_type_{name}_opened.svg`
   - Light variants: `file_type_light_{name}.svg`, or both
     `folder_type_light_{name}.svg` and `folder_type_light_{name}_opened.svg`

3. **Check config entry**: Verify the entry in `supportedExtensions.ts` or
   `supportedFolders.ts`:
   - Follows ESLint `perfectionist` ordering (ASCII code-point order and
     property order from `AGENTS.md`)?
   - Does the `icon` value match the SVG filename?
   - Are `extensions` entries formatted correctly (no leading dot for
     non-filename entries)?
   - If `light: true`, do the light SVG(s) exist (both closed and opened for
     folders)?
   - If folder, does the `_opened.svg` variant exist and match the
     `default_folder` shape/margin/overlay rules in `AGENTS.md`?

4. **Check for common issues**:
   - Duplicate entries
   - Empty `extensions` array
   - Non-present `extensions` array without alternatives (languages/globs)
   - ESLint/Prettier violations (single quotes, trailing commas, default 80-char
     Prettier width)
   - SVG lint/optimization issues (`npm run lint:svgo <svg-files>` and
     `npm run lint:svg <svg-files>`)

5. **Check language entry** (if applicable): Verify `languages.ts` entry has
   correct VS Code language IDs.

6. **Report findings**: Summarize what’s correct and what needs fixing.

PR: $ARGUMENTS
