// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The Library "Folders" panel: the open project's folder tree and Open Folder.
// Rows select the folder the grid shows, take photo and folder drops, and
// offer new subfolder, rename and delete. Library sources (Safelight 3.2.4:
// photos on a server, opened like a folder) are rows of the same look below the
// tree; an open source's folders are the tree, which then changes nothing.

import type { DragEvent } from "react";
import { uniqueFolderName } from "./folder-names";
import { React, api } from "./rt";
import type { FolderNode, LibrarySourceEntry, UITokens } from "./safelight";

// Drag payload MIME types. Photos carry a JSON id array; a folder carries its
// relative path. Custom types so folder rows only accept our own drags.
export const DND_PHOTOS = "application/x-safelight-photos";
export const DND_FOLDER = "application/x-safelight-folder";

const P = "safelight-folders";

export const CLASS = {
  panel: P,
  empty: `${P}-empty`,
  row: `${P}-row`,
  rowIdle: `${P}-row-idle`,
  rowActive: `${P}-row-active`,
  rowDragOver: `${P}-row-dragover`,
  rowGone: `${P}-row-gone`,
  toggle: `${P}-toggle`,
  spacer: `${P}-spacer`,
  name: `${P}-name`,
  nameInput: `${P}-name-input`,
  actions: `${P}-actions`,
  action: `${P}-action`,
  actionDanger: `${P}-action-danger`,
  count: `${P}-count`,
} as const;

/** The look core gave this panel with Tailwind utilities, as plain CSS (the
 *  app's Tailwind build never scans an extension). `:where()` drops the rules
 *  to zero specificity, so any stylesheet that restyles buttons or inputs wins
 *  over them as it wins over core's layered utilities. Text takes core's small
 *  type size, which grows under Accessibility ▸ Larger text. */
export function foldersCss(t: UITokens): string {
  const c = CLASS;
  return `
:where(.${c.panel}) { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem; }
:where(.${c.empty}) { padding: 0.25rem 0.5rem; font-size: ${t.textSm}; color: ${t.textMuted}; }
:where(.${c.row}) { display: flex; cursor: pointer; align-items: center; gap: 0.25rem; border-radius: 0.25rem; padding-block: 0.25rem; padding-right: 0.25rem; font-size: ${t.textSm}; }
:where(.${c.rowDragOver}) { background-color: color-mix(in oklab, ${t.accent} 20%, transparent); box-shadow: 0 0 0 1px ${t.accent}; }
:where(.${c.rowActive}) { background-color: ${t.surface3}; color: ${t.textPrimary}; }
:where(.${c.rowIdle}) { color: ${t.textSecondary}; }
@media (hover: hover) { :where(.${c.rowIdle}:hover) { background-color: ${t.surface2}; color: ${t.textPrimary}; } }
:where(.${c.toggle}) { width: 0.75rem; padding-inline: 0; flex-shrink: 0; }
:where(.${c.spacer}) { width: 0.75rem; flex-shrink: 0; }
:where(.${c.name}) { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:where(.${c.nameInput}) { min-width: 0; flex: 1; }
:where(.${c.actions}) { display: flex; flex-shrink: 0; align-items: center; gap: 0.125rem; }
:where(.${c.action}) { display: none; }
@media (hover: hover) { :where(.${c.row}:hover .${c.action}) { display: inline-flex; } :where(.${c.actionDanger}:hover) { color: ${t.labelRed}; } }
:where(.${c.count}) { margin-left: 0.125rem; color: ${t.textMuted}; }
:where(.${c.rowGone} .${c.name}, .${c.rowGone} .${c.count}) { opacity: 0.4; }
`;
}

const NO_SOURCES: LibrarySourceEntry[] = [];

const NOT_ON_DISK = "This folder isn't on disk. It's kept for its photos whose original is missing.";

// Shared row behaviour threaded down the folder tree.
interface FolderTreeCtx {
  /** The open project is a library source: nothing in it can be changed. */
  readOnly: boolean;
  activeFolder: string | null;
  onSelect: (path: string) => void;
  editing: string | null;
  setEditing: (path: string | null) => void;
  onNewFolder: (node: FolderNode) => Promise<void>;
}

export function FoldersPanel() {
  const { Button } = api.ui;
  const { useUIStore, useProjectStore } = api.stores;
  const activeFolder = useUIStore((s) => s.activeFolder);
  const setActiveFolder = useUIStore((s) => s.setActiveFolder);
  const projectName = useProjectStore((s) => s.name);
  const tree = useProjectStore((s) => s.tree);
  const opening = useProjectStore((s) => s.opening);
  const openProjectPicker = useProjectStore((s) => s.openProjectPicker);
  // Absent before Safelight 3.2.4; the same on every render, so the hooks keep their order.
  const sources = (api.library?.useSources ?? (() => NO_SOURCES))();
  const openSource = (api.library?.useOpenSource ?? (() => null))();
  const t = api.i18n.useT();

  // relPath of the folder being renamed inline (null = none).
  const [editing, setEditing] = React.useState<string | null>(null);

  const onNewFolder = async (node: FolderNode) => {
    const name = uniqueFolderName(
      node.children.map((c) => c.name),
      api.i18n.t("Untitled Folder"),
    );
    const created = await api.project.createFolder(node.path, name);
    if (created) setEditing(created);
  };

  const ctx: FolderTreeCtx = {
    readOnly: openSource !== null,
    activeFolder,
    onSelect: setActiveFolder,
    editing,
    setEditing,
    onNewFolder,
  };

  return (
    <div className={CLASS.panel}>
      {tree ? (
        <>
          <FolderRow node={tree} depth={0} label={projectName || tree.name} ctx={ctx} />
          {tree.children.map((c) => (
            <FolderTree key={c.path} node={c} depth={1} ctx={ctx} />
          ))}
        </>
      ) : (
        <p className={CLASS.empty}>{t("No folder open")}</p>
      )}
      {sources
        .filter((source) => !source.open)
        .map((source) => (
          <div
            key={source.id}
            title={t("Open {name}", { name: source.name })}
            onClick={() => {
              if (!opening) void api.library?.openSource?.(source.id);
            }}
            style={{ paddingLeft: 8 }}
            className={`${CLASS.row} ${CLASS.rowIdle}`}
          >
            <span className={CLASS.spacer} />
            <span className={CLASS.name}>{source.name}</span>
          </div>
        ))}
      <Button
        full
        size="sm"
        title={t(
          "Open a folder to work in. Its images are decoded and cached in a .safelight working directory inside it.",
        )}
        onClick={() => void openProjectPicker()}
        disabled={opening}
      >
        {opening ? t("Opening…") : t("Open Folder…")}
      </Button>
    </div>
  );
}

// One folder row; subtree rows collapse behind a disclosure toggle.
function FolderTree({ node, depth, ctx }: { node: FolderNode; depth: number; ctx: FolderTreeCtx }) {
  const [expanded, setExpanded] = React.useState(true);
  return (
    <>
      <FolderRow
        node={node}
        depth={depth}
        ctx={ctx}
        expanded={node.children.length > 0 ? expanded : undefined}
        onToggle={() => setExpanded((e) => !e)}
      />
      {expanded && node.children.map((c) => <FolderTree key={c.path} node={c} depth={depth + 1} ctx={ctx} />)}
    </>
  );
}

function FolderRow({
  node,
  depth,
  label,
  ctx,
  expanded,
  onToggle,
}: {
  node: FolderNode;
  depth: number;
  label?: string;
  ctx: FolderTreeCtx;
  expanded?: boolean;
  onToggle?: () => void;
}) {
  const { Button } = api.ui;
  const t = api.i18n.useT();
  const isActive = ctx.activeFolder === node.path;
  const isRoot = node.path === "";
  const isEditing = ctx.editing === node.path;
  // Gone from disk, kept for its missing photos (Safelight 3.2.10): it can be
  // selected, but nothing on disk can change it.
  const gone = node.gone === true;
  const fixed = ctx.readOnly || gone;
  const [dragOver, setDragOver] = React.useState(false);

  const handleDelete = async () => {
    const ok = await api.ui.confirmDialog({
      title: api.i18n.t("Delete folder"),
      message: api.i18n.t(
        'Delete the folder "{name}" and everything inside it from disk, and remove its photos from the catalogue? This can\'t be undone.',
        { name: node.name },
      ),
      confirmLabel: api.i18n.t("Delete"),
      variant: "danger",
    });
    if (ok) void api.project.deleteFolder(node.path);
  };

  const handleDrop = (e: DragEvent) => {
    if (fixed) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const photos = e.dataTransfer.getData(DND_PHOTOS);
    if (photos) {
      void api.project.movePhotos(JSON.parse(photos) as string[], node.path);
      return;
    }
    const folder = e.dataTransfer.getData(DND_FOLDER);
    if (folder) void api.project.moveFolder(folder, node.path);
  };

  const state = dragOver ? CLASS.rowDragOver : isActive ? CLASS.rowActive : CLASS.rowIdle;
  const actionTitle = (name: string) => (gone ? t(NOT_ON_DISK) : name);

  return (
    <div
      draggable={!isRoot && !isEditing && !fixed}
      onDragStart={(e) => {
        e.dataTransfer.setData(DND_FOLDER, node.path);
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => {
        const types = e.dataTransfer.types;
        if (!fixed && (types.includes(DND_PHOTOS) || types.includes(DND_FOLDER))) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (!dragOver) setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => ctx.onSelect(node.path)}
      style={{ paddingLeft: 8 + depth * 12 }}
      className={gone ? `${CLASS.row} ${state} ${CLASS.rowGone}` : `${CLASS.row} ${state}`}
    >
      {expanded !== undefined ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onToggle?.();
          }}
          className={CLASS.toggle}
        >
          {expanded ? "▾" : "▸"}
        </Button>
      ) : (
        <span className={CLASS.spacer} />
      )}

      {isEditing ? (
        <RenameField node={node} onDone={() => ctx.setEditing(null)} />
      ) : (
        <span className={CLASS.name} title={gone ? t(NOT_ON_DISK) : undefined}>
          {label ?? node.name}
        </span>
      )}

      {ctx.readOnly ? (
        node.count > 0 && (
          <div className={CLASS.actions}>
            <span className={CLASS.count}>{node.count}</span>
          </div>
        )
      ) : !isEditing && (
        <div className={CLASS.actions}>
          <Button
            variant="ghost"
            size="sm"
            title={actionTitle(t("New subfolder"))}
            aria-label={t("New subfolder")}
            disabled={gone}
            onClick={(e) => {
              e.stopPropagation();
              void ctx.onNewFolder(node);
            }}
            className={CLASS.action}
          >
            +
          </Button>
          {!isRoot && (
            <>
              <Button
                variant="ghost"
                size="sm"
                title={actionTitle(t("Rename folder"))}
                disabled={gone}
                onClick={(e) => {
                  e.stopPropagation();
                  ctx.setEditing(node.path);
                }}
                aria-label={t("Rename folder")}
                className={CLASS.action}
              >
                ✎
              </Button>
              <Button
                variant="ghost"
                size="sm"
                title={actionTitle(t("Delete folder"))}
                aria-label={t("Delete folder")}
                disabled={gone}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleDelete();
                }}
                className={`${CLASS.action} ${CLASS.actionDanger}`}
              >
                {"\u{1F5D1}︎"}
              </Button>
            </>
          )}
          {node.count > 0 && <span className={CLASS.count}>{node.count}</span>}
        </div>
      )}
    </div>
  );
}

// Mounted afresh for every rename, so the draft starts as the current name
// before the field focuses and selects it; a value change after the select
// would drop the selection and append to the old name.
function RenameField({ node, onDone }: { node: FolderNode; onDone: () => void }) {
  const { TextInput } = api.ui;
  const t = api.i18n.useT();
  const [draft, setDraft] = React.useState(node.name);
  const cancelRef = React.useRef(false);

  // Single commit path: Enter/Escape just blur the input, and onBlur decides
  // whether to apply (avoids renaming twice off the now-stale path).
  const commit = (value: string) => {
    onDone();
    if (cancelRef.current) return;
    void api.project.renameFolder(node.path, value);
  };

  return (
    <TextInput
      value={draft}
      onChange={setDraft}
      autoFocus
      onFocus={(e) => e.currentTarget.select()}
      aria-label={t("Folder name")}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        else if (e.key === "Escape") {
          cancelRef.current = true;
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => commit(e.currentTarget.value)}
      className={CLASS.nameInput}
    />
  );
}
