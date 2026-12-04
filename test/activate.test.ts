// What activate() registers: the Folders panel under core's old panel id, title
// and dock spot (so saved layouts keep it), and the stylesheet that gives it
// core's look.

import { describe, expect, it } from "vitest";
import { CLASS, FoldersPanel } from "../src/FoldersPanel";
import { PANEL_ID, STYLESHEET_ID, activate } from "../src/index";
import { fakeApi } from "./support/fake-api";

describe("activate", () => {
  it("registers exactly the Folders panel, as core's core.folders did", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.panels).toHaveLength(1);
    expect(rig.panels[0]).toEqual({
      id: "core.folders",
      title: "Folders",
      component: FoldersPanel,
      defaultDock: { module: "library", direction: "left", order: 0, width: 240 },
    });
    expect(PANEL_ID).toBe("core.folders");
  });

  it("registers one stylesheet for the panel's classes, coloured from the theme tokens", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.stylesheets.map((s) => s.id)).toEqual([STYLESHEET_ID]);
    const css = rig.stylesheets[0].css;
    expect(css).toContain(`:where(.${CLASS.row}) {`);
    expect(css).toContain(
      `:where(.${CLASS.rowActive}) { background-color: var(--color-surface-3); color: var(--color-text-primary); }`,
    );
    expect(css).toContain(
      `:where(.${CLASS.rowDragOver}) { background-color: color-mix(in oklab, var(--color-accent) 20%, transparent); box-shadow: 0 0 0 1px var(--color-accent); }`,
    );
    expect(css).toContain(`:where(.${CLASS.row}:hover .${CLASS.action}) { display: inline-flex; }`);
    expect(css).toContain(`:where(.${CLASS.actionDanger}:hover) { color: var(--color-label-red); }`);
    // A folder gone from disk dims as a missing photo's preview does.
    expect(css).toContain(`:where(.${CLASS.rowGone} .${CLASS.name}, .${CLASS.rowGone} .${CLASS.count}) { opacity: 0.4; }`);
  });

  it("gives the disclosure toggle the spacer's width, so siblings line up and each level steps 12 px", () => {
    const rig = fakeApi();
    activate(rig.api);
    const lines = rig.stylesheets[0].css.split("\n");
    const declarations = (c: string) => {
      const rule = lines.find((line) => line.startsWith(`:where(.${c}) {`)) ?? "";
      const body = rule.slice(rule.indexOf("{") + 1, rule.lastIndexOf("}"));
      return new Map(
        body
          .split(";")
          .map((d) => d.split(":").map((p) => p.trim()))
          .filter(([name]) => name)
          .map(([name, value]) => [name, value] as const),
      );
    };
    const toggle = declarations(CLASS.toggle);
    const spacer = declarations(CLASS.spacer);
    expect(spacer.get("width")).toBe("0.75rem");
    expect(toggle.get("width")).toBe(spacer.get("width"));
    expect(toggle.get("padding-inline")).toBe("0");
  });

  it("keeps every rule at zero specificity", () => {
    const rig = fakeApi();
    activate(rig.api);
    const rules = rig.stylesheets[0].css.split("\n").filter((line) => line.includes("safelight-folders"));
    const selectors = rules.flatMap((line) => line.match(/[^{}]+(?=\{)/g) ?? []).map((s) => s.trim());
    const plain = selectors.filter((s) => !s.startsWith("@media") && !s.startsWith(":where("));
    expect(plain).toEqual([]);
  });

  it("sizes the panel's text from core's small type token, which follows Accessibility ▸ Larger text", () => {
    const rig = fakeApi();
    activate(rig.api);
    const css = rig.stylesheets[0].css;
    for (const c of [CLASS.empty, CLASS.row]) {
      const rule = css.split("\n").find((line) => line.startsWith(`:where(.${c}) {`));
      expect(rule).toContain("font-size: var(--sl-text-sm);");
    }
    expect(css).not.toMatch(/font-size:\s*\d+px/);
    expect(css).not.toContain("sl-larger-text");
  });
});
