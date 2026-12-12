// A stand-in Safelight API over real React and zustand. The project store holds
// a folder tree that the folder operations edit the way core's do (create adds
// a child and returns its path, rename and delete change the tree, delete also
// clears a selection inside the folder); moves are only recorded. Every
// operation is recorded, and so is every registration. Confirm requests wait
// in `confirms` until the test answers them. Text comes from `messages`, the
// locale file core would read, else the English key.

import * as React from "react";
import { create, type StoreApi as ZustandStore, type UseBoundStore } from "zustand";
import type {
  ButtonProps,
  ConfirmDialogOptions,
  FolderNode,
  PanelContribution,
  ProjectState,
  SafelightAPI,
  StylesheetContribution,
  TextInputProps,
  UIState,
  UITokens,
} from "../../src/safelight";

type StoreApi<T> = UseBoundStore<ZustandStore<T>>;
type UIStoreState = Pick<UIState, "activeFolder" | "setActiveFolder">;
type ProjectStoreState = Pick<ProjectState, "name" | "tree" | "opening" | "openProjectPicker">;
type Tokens = Pick<
  UITokens,
  "surface1" | "surface2" | "surface3" | "textPrimary" | "textSecondary" | "textMuted" | "accent" | "labelRed" | "textSm"
>;

/** The members of the API the extension touches; the rest stay absent. */
interface FakeMembers {
  version: SafelightAPI["version"];
  extensionId: string;
  react: SafelightAPI["react"];
  registerPanel: SafelightAPI["registerPanel"];
  registerStylesheet: SafelightAPI["registerStylesheet"];
  ui: { tokens: Tokens } & Pick<SafelightAPI["ui"], "confirmDialog"> & {
      Button: (props: ButtonProps) => React.ReactElement;
      TextInput: (props: TextInputProps) => React.ReactElement;
    };
  stores: { useUIStore: StoreApi<UIStoreState>; useProjectStore: StoreApi<ProjectStoreState> };
  project: Pick<SafelightAPI["project"], "createFolder" | "renameFolder" | "moveFolder" | "movePhotos" | "deleteFolder">;
  library?: FakeLibrary;
  i18n: SafelightAPI["i18n"];
}

export type FakeLibrary = Pick<SafelightAPI["library"], "useSources" | "useOpenSource" | "openSource">;

export const TOKENS: Tokens = {
  surface1: "var(--color-surface-1)",
  surface2: "var(--color-surface-2)",
  surface3: "var(--color-surface-3)",
  textPrimary: "var(--color-text-primary)",
  textSecondary: "var(--color-text-secondary)",
  textMuted: "var(--color-text-muted)",
  accent: "var(--color-accent)",
  labelRed: "var(--color-label-red)",
  textSm: "var(--sl-text-sm)",
};

function Button({ variant = "secondary", size = "md", full: _full, active: _active, ...rest }: ButtonProps) {
  return React.createElement("button", { type: "button", "data-kit": "button", "data-kit-variant": variant, "data-kit-size": size, ...rest });
}

function TextInput({ value, onChange, ...rest }: TextInputProps) {
  return React.createElement("input", { "data-kit": "text-input", value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value), ...rest });
}

export type ProjectCall =
  | { op: "createFolder"; parentRel: string; name: string }
  | { op: "renameFolder"; rel: string; newName: string }
  | { op: "moveFolder"; srcRel: string; destParentRel: string }
  | { op: "movePhotos"; ids: string[]; destRel: string }
  | { op: "deleteFolder"; rel: string };

export interface PendingConfirm {
  options: ConfirmDialogOptions;
  resolve(confirmed: boolean): void;
}

export interface Rig {
  api: SafelightAPI;
  ui: StoreApi<UIStoreState>;
  project: StoreApi<ProjectStoreState>;
  /** Every folder operation called, in order. */
  calls: ProjectCall[];
  /** How many times the project picker was asked for. */
  readonly pickerOpens: number;
  confirms: PendingConfirm[];
  panels: PanelContribution[];
  stylesheets: StylesheetContribution[];
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

export const folder = (path: string, children: FolderNode[] = [], count = 0): FolderNode => ({
  name: path.slice(path.lastIndexOf("/") + 1),
  path,
  children,
  count,
});

const joinRel = (dir: string, name: string) => (dir ? `${dir}/${name}` : name);

function mapTree(node: FolderNode, fn: (n: FolderNode) => FolderNode | null): FolderNode | null {
  const next = fn(node);
  if (!next) return null;
  const children = next.children.map((c) => mapTree(c, fn)).filter((c): c is FolderNode => c !== null);
  return { ...next, children };
}

function reroot(node: FolderNode, from: string, to: string): FolderNode {
  const path = node.path === from ? to : `${to}${node.path.slice(from.length)}`;
  return { ...node, path, children: node.children.map((c) => reroot(c, from, to)) };
}

export interface RigOptions {
  name?: string;
  tree?: FolderNode | null;
  activeFolder?: string | null;
  opening?: boolean;
  library?: FakeLibrary;
  language?: string;
  messages?: Record<string, string>;
}

export function fakeApi({
  name = "pics",
  tree = null,
  activeFolder = null,
  opening = false,
  library,
  language = "en",
  messages = {},
}: RigOptions = {}): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const calls: ProjectCall[] = [];
  const confirms: PendingConfirm[] = [];
  const panels: PanelContribution[] = [];
  const stylesheets: StylesheetContribution[] = [];

  const ui: StoreApi<UIStoreState> = create<UIStoreState>()((set) => ({
    activeFolder,
    setActiveFolder: (path) => set({ activeFolder: path }),
  }));

  let pickerOpens = 0;

  const project: StoreApi<ProjectStoreState> = create<ProjectStoreState>()(() => ({
    name,
    tree,
    opening,
    openProjectPicker: async () => {
      pickerOpens++;
    },
  }));

  const editTree = (fn: (n: FolderNode) => FolderNode | null) => {
    const current = project.getState().tree;
    if (current) project.setState({ tree: mapTree(current, fn) });
  };

  const members: FakeMembers = {
    version: 1,
    extensionId: "safelight.folders",
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerStylesheet: (c) => void stylesheets.push(c),
    ui: {
      tokens: TOKENS,
      Button,
      TextInput,
      confirmDialog: (options) => new Promise<boolean>((resolve) => void confirms.push({ options, resolve })),
    },
    stores: { useUIStore: ui, useProjectStore: project },
    project: {
      createFolder: async (parentRel, name) => {
        calls.push({ op: "createFolder", parentRel, name });
        const path = joinRel(parentRel, name);
        editTree((n) => (n.path === parentRel ? { ...n, children: [...n.children, folder(path)] } : n));
        return path;
      },
      renameFolder: async (rel, newName) => {
        calls.push({ op: "renameFolder", rel, newName });
        const parent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
        const to = joinRel(parent, newName);
        editTree((n) => (n.path === rel ? { ...reroot(n, rel, to), name: newName } : n));
      },
      moveFolder: async (srcRel, destParentRel) => void calls.push({ op: "moveFolder", srcRel, destParentRel }),
      movePhotos: async (ids, destRel) => void calls.push({ op: "movePhotos", ids, destRel }),
      deleteFolder: async (rel) => {
        calls.push({ op: "deleteFolder", rel });
        editTree((n) => (n.path === rel ? null : n));
        const active = ui.getState().activeFolder;
        if (active !== null && (active === rel || active.startsWith(`${rel}/`))) ui.getState().setActiveFolder(null);
      },
    },
    library,
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
  };
  return {
    api: members as unknown as SafelightAPI,
    ui,
    project,
    calls,
    get pickerOpens() {
      return pickerOpens;
    },
    confirms,
    panels,
    stylesheets,
    asked,
  };
}
