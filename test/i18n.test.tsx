// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// Folders in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel reads it through api.i18n, and what it
// registers (the panel's title) Safelight translates under the same key. Every
// locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FoldersPanel } from "../src/FoldersPanel";
import { activate } from "../src/index";
import { React } from "../src/rt";
import type { FolderNode } from "../src/safelight";
import { fakeApi, folder, type FakeLibrary, type RigOptions } from "./support/fake-api";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const manifest = JSON.parse(readFileSync(join(ROOT, "safelight.json"), "utf8")) as {
  name: string;
  minAppVersion: string;
  languages: { available: string[] };
};
const locale = (code: string): Record<string, string> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const TREE: FolderNode = folder("", [folder("trip", [], 2), { ...folder("Archive", [], 3), gone: true }]);

const library = (open: boolean): FakeLibrary => ({
  useSources: () => [{ id: "immich", name: "Immich", extensionId: "ext.immich", open }],
  useOpenSource: () => (open ? { id: "immich", name: "Immich" } : null),
  openSource: async () => {},
});

afterEach(cleanup);

function mount(options: RigOptions) {
  const rig = fakeApi(options);
  activate(rig.api);
  render(<FoldersPanel />);
  return rig;
}

/** Every key Folders shows: what it registers, and what its panel asks for in
 *  every state it has. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name]);
  const asked: Set<string>[] = [];
  const empty = mount({ tree: null, library: library(false) });
  for (const p of empty.panels) keys.add(p.title);
  asked.push(empty.asked);
  cleanup();
  asked.push(mount({ tree: null, opening: true }).asked);
  cleanup();
  asked.push(mount({ tree: TREE, library: library(true) }).asked);
  cleanup();

  const rig = mount({ tree: TREE });
  fireEvent.click(screen.getAllByRole("button", { name: "Delete folder" })[0]);
  expect(rig.confirms).toHaveLength(1);
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "New subfolder" })[0]));
  expect(screen.getByRole("textbox", { name: "Folder name" })).toBeTruthy();
  asked.push(rig.asked);
  for (const set of asked) for (const k of set) keys.add(k);
  return keys;
}

describe("Folders in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel's rows and buttons in the language in use", () => {
    const fr = locale("fr");
    mount({ tree: TREE, language: "fr", messages: fr, library: library(false) });
    expect(screen.getByRole("button", { name: "Ouvrir un dossier…" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Nouveau sous-dossier" }).length).toBeGreaterThan(0);
    expect(screen.getByText("Immich").closest("div")?.getAttribute("title")).toBe("Ouvrir Immich");
    expect(screen.getByText("Archive").getAttribute("title")).toBe(
      fr["This folder isn't on disk. It's kept for its photos whose original is missing."],
    );
  });

  it("asks before deleting in the language in use, naming the folder", () => {
    const rig = mount({ tree: TREE, language: "de", messages: locale("de") });
    fireEvent.click(screen.getAllByRole("button", { name: "Ordner löschen" })[0]);
    expect(rig.confirms[0].options).toMatchObject({
      title: "Ordner löschen",
      message: expect.stringMatching(/^Den Ordner „trip“ /),
      confirmLabel: "Löschen",
    });
  });

  it("names a new folder in the language in use", async () => {
    const rig = mount({ tree: TREE, language: "zh-Hans", messages: locale("zh-Hans") });
    await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "新建子文件夹" })[0]));
    expect(rig.calls[0]).toEqual({ op: "createFolder", parentRel: "", name: "未命名文件夹" });
  });
});
