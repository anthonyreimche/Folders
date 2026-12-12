# Folders for Safelight

The Library **Folders** panel: the open project's folder tree.

- **Select:** click a folder to show its photos in the grid; click the
  project's name at the top to show the photos in the project folder itself.
  To see the whole project, choose All Photos in the Library Filters panel, or
  turn on Preferences ▸ Library ▸ Show photos in subfolders so a folder also
  shows everything under it. Folders with subfolders fold away behind the
  arrow beside them.
- **Open Folder:** the button under the tree opens another project folder.
- **New subfolder (+), Rename (✎) and Delete (🗑):** these show when the
  pointer is over a row. A new subfolder starts as "Untitled Folder", ready to
  be renamed; Enter or clicking away keeps the name, Escape cancels. Delete
  asks first: it removes the folder and everything in it from disk, and its
  photos from the catalogue.
- **Drag and drop:** drop photos from the grid onto a folder to move them
  there, or drag a folder onto another to move it inside.

Every change happens on disk. Ratings, edits and cached previews follow the
photos.

**Folders gone from disk** (Safelight 3.2.10 and later): a folder that was
moved or deleted while its photos were in the catalogue stays in the tree,
dimmed, so its photos can still be found and pointed at their new place with
**Locate…** in the grid. It offers no new folder, rename, delete or drag and
drop, since there is nothing on disk to change.

**Web folders** (Safelight 3.2.4 and later): photos an extension brings in
from a server, such as Immich albums with **Immich Web Folders**, show as a
row under the tree. Click it to open them like a folder: the server's albums
become the tree. Nothing on the server can be changed from here, so the tree
then offers no new folder, rename, delete or drag and drop.

Until Safelight 3.2.0 this panel was built in. It keeps the built-in panel's
id (`core.folders`), so layouts saved before then keep it where it was.

## Languages

From 1.2.0, on Safelight 3.2.11 or newer, the panel follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. A new folder takes its name in that language too ("Untitled Folder" in English). The translations are in `locales/`, keyed by the English text.

## Development

```bash
npm install
npm run typecheck
npm run build    # dist/index.js, the file Safelight loads
npm test         # vitest; the bundle checks read dist/, so build first
npm run check    # all three, in that order
```

Safelight hands the extension its own React through `api.react`, so the
bundle never includes React. `src/safelight.d.ts` is a copy of the app's
extension API types (`extension-types/safelight.d.ts` in the Safelight repo).

## Licence

GPL-3.0-only with an attribution term (GPL v3 §7b), the same licence as Safelight; see LICENSE. Copyright (C) 2026 Anthony Reimche.
