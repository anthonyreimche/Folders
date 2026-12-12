//#region src/folder-names.ts
function e(e, t = "Untitled Folder") {
	let n = new Set(e);
	if (!n.has(t)) return t;
	for (let e = 2;; e++) if (!n.has(`${t} ${e}`)) return `${t} ${e}`;
}
//#endregion
//#region src/rt.ts
var t, n;
function r(e) {
	n = e, t = e.react;
}
//#endregion
//#region src/FoldersPanel.tsx
var i = "application/x-safelight-folder", a = "safelight-folders", o = {
	panel: a,
	empty: `${a}-empty`,
	row: `${a}-row`,
	rowIdle: `${a}-row-idle`,
	rowActive: `${a}-row-active`,
	rowDragOver: `${a}-row-dragover`,
	rowGone: `${a}-row-gone`,
	toggle: `${a}-toggle`,
	spacer: `${a}-spacer`,
	name: `${a}-name`,
	nameInput: `${a}-name-input`,
	actions: `${a}-actions`,
	action: `${a}-action`,
	actionDanger: `${a}-action-danger`,
	count: `${a}-count`
};
function s(e) {
	let t = o;
	return `
:where(.${t.panel}) { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.5rem; }
:where(.${t.empty}) { padding: 0.25rem 0.5rem; font-size: ${e.textSm}; color: ${e.textMuted}; }
:where(.${t.row}) { display: flex; cursor: pointer; align-items: center; gap: 0.25rem; border-radius: 0.25rem; padding-block: 0.25rem; padding-right: 0.25rem; font-size: ${e.textSm}; }
:where(.${t.rowDragOver}) { background-color: color-mix(in oklab, ${e.accent} 20%, transparent); box-shadow: 0 0 0 1px ${e.accent}; }
:where(.${t.rowActive}) { background-color: ${e.surface3}; color: ${e.textPrimary}; }
:where(.${t.rowIdle}) { color: ${e.textSecondary}; }
@media (hover: hover) { :where(.${t.rowIdle}:hover) { background-color: ${e.surface2}; color: ${e.textPrimary}; } }
:where(.${t.toggle}) { width: 0.75rem; padding-inline: 0; flex-shrink: 0; }
:where(.${t.spacer}) { width: 0.75rem; flex-shrink: 0; }
:where(.${t.name}) { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:where(.${t.nameInput}) { min-width: 0; flex: 1; }
:where(.${t.actions}) { display: flex; flex-shrink: 0; align-items: center; gap: 0.125rem; }
:where(.${t.action}) { display: none; }
@media (hover: hover) { :where(.${t.row}:hover .${t.action}) { display: inline-flex; } :where(.${t.actionDanger}:hover) { color: ${e.labelRed}; } }
:where(.${t.count}) { margin-left: 0.125rem; color: ${e.textMuted}; }
:where(.${t.rowGone} .${t.name}, .${t.rowGone} .${t.count}) { opacity: 0.4; }
`;
}
var c = [], l = "This folder isn't on disk. It's kept for its photos whose original is missing.";
function u() {
	let { Button: r } = n.ui, { useUIStore: i, useProjectStore: a } = n.stores, s = i((e) => e.activeFolder), l = i((e) => e.setActiveFolder), u = a((e) => e.name), p = a((e) => e.tree), m = a((e) => e.opening), h = a((e) => e.openProjectPicker), g = (n.library?.useSources ?? (() => c))(), _ = (n.library?.useOpenSource ?? (() => null))(), v = n.i18n.useT(), [y, b] = t.useState(null), x = {
		readOnly: _ !== null,
		activeFolder: s,
		onSelect: l,
		editing: y,
		setEditing: b,
		onNewFolder: async (t) => {
			let r = e(t.children.map((e) => e.name), n.i18n.t("Untitled Folder")), i = await n.project.createFolder(t.path, r);
			i && b(i);
		}
	};
	return /* @__PURE__ */ t.createElement("div", { className: o.panel }, p ? /* @__PURE__ */ t.createElement(t.Fragment, null, /* @__PURE__ */ t.createElement(f, {
		node: p,
		depth: 0,
		label: u || p.name,
		ctx: x
	}), p.children.map((e) => /* @__PURE__ */ t.createElement(d, {
		key: e.path,
		node: e,
		depth: 1,
		ctx: x
	}))) : /* @__PURE__ */ t.createElement("p", { className: o.empty }, v("No folder open")), g.filter((e) => !e.open).map((e) => /* @__PURE__ */ t.createElement("div", {
		key: e.id,
		title: v("Open {name}", { name: e.name }),
		onClick: () => {
			m || n.library?.openSource?.(e.id);
		},
		style: { paddingLeft: 8 },
		className: `${o.row} ${o.rowIdle}`
	}, /* @__PURE__ */ t.createElement("span", { className: o.spacer }), /* @__PURE__ */ t.createElement("span", { className: o.name }, e.name))), /* @__PURE__ */ t.createElement(r, {
		full: !0,
		size: "sm",
		title: v("Open a folder to work in. Its images are decoded and cached in a .safelight working directory inside it."),
		onClick: () => void h(),
		disabled: m
	}, v(m ? "Opening…" : "Open Folder…")));
}
function d({ node: e, depth: n, ctx: r }) {
	let [i, a] = t.useState(!0);
	return /* @__PURE__ */ t.createElement(t.Fragment, null, /* @__PURE__ */ t.createElement(f, {
		node: e,
		depth: n,
		ctx: r,
		expanded: e.children.length > 0 ? i : void 0,
		onToggle: () => a((e) => !e)
	}), i && e.children.map((e) => /* @__PURE__ */ t.createElement(d, {
		key: e.path,
		node: e,
		depth: n + 1,
		ctx: r
	})));
}
function f({ node: e, depth: r, label: a, ctx: s, expanded: c, onToggle: u }) {
	let { Button: d } = n.ui, f = n.i18n.useT(), m = s.activeFolder === e.path, h = e.path === "", g = s.editing === e.path, _ = e.gone === !0, v = s.readOnly || _, [y, b] = t.useState(!1), x = async () => {
		await n.ui.confirmDialog({
			title: n.i18n.t("Delete folder"),
			message: n.i18n.t("Delete the folder \"{name}\" and everything inside it from disk, and remove its photos from the catalogue? This can't be undone.", { name: e.name }),
			confirmLabel: n.i18n.t("Delete"),
			variant: "danger"
		}) && n.project.deleteFolder(e.path);
	}, S = (t) => {
		if (v) return;
		t.preventDefault(), t.stopPropagation(), b(!1);
		let r = t.dataTransfer.getData("application/x-safelight-photos");
		if (r) {
			n.project.movePhotos(JSON.parse(r), e.path);
			return;
		}
		let a = t.dataTransfer.getData(i);
		a && n.project.moveFolder(a, e.path);
	}, C = y ? o.rowDragOver : m ? o.rowActive : o.rowIdle, w = (e) => _ ? f(l) : e;
	return /* @__PURE__ */ t.createElement("div", {
		draggable: !h && !g && !v,
		onDragStart: (t) => {
			t.dataTransfer.setData(i, e.path), t.dataTransfer.effectAllowed = "move";
		},
		onDragOver: (e) => {
			let t = e.dataTransfer.types;
			!v && (t.includes("application/x-safelight-photos") || t.includes("application/x-safelight-folder")) && (e.preventDefault(), e.dataTransfer.dropEffect = "move", y || b(!0));
		},
		onDragLeave: () => b(!1),
		onDrop: S,
		onClick: () => s.onSelect(e.path),
		style: { paddingLeft: 8 + r * 12 },
		className: _ ? `${o.row} ${C} ${o.rowGone}` : `${o.row} ${C}`
	}, c === void 0 ? /* @__PURE__ */ t.createElement("span", { className: o.spacer }) : /* @__PURE__ */ t.createElement(d, {
		variant: "ghost",
		size: "sm",
		onClick: (e) => {
			e.stopPropagation(), u?.();
		},
		className: o.toggle
	}, c ? "▾" : "▸"), g ? /* @__PURE__ */ t.createElement(p, {
		node: e,
		onDone: () => s.setEditing(null)
	}) : /* @__PURE__ */ t.createElement("span", {
		className: o.name,
		title: _ ? f(l) : void 0
	}, a ?? e.name), s.readOnly ? e.count > 0 && /* @__PURE__ */ t.createElement("div", { className: o.actions }, /* @__PURE__ */ t.createElement("span", { className: o.count }, e.count)) : !g && /* @__PURE__ */ t.createElement("div", { className: o.actions }, /* @__PURE__ */ t.createElement(d, {
		variant: "ghost",
		size: "sm",
		title: w(f("New subfolder")),
		"aria-label": f("New subfolder"),
		disabled: _,
		onClick: (t) => {
			t.stopPropagation(), s.onNewFolder(e);
		},
		className: o.action
	}, "+"), !h && /* @__PURE__ */ t.createElement(t.Fragment, null, /* @__PURE__ */ t.createElement(d, {
		variant: "ghost",
		size: "sm",
		title: w(f("Rename folder")),
		disabled: _,
		onClick: (t) => {
			t.stopPropagation(), s.setEditing(e.path);
		},
		"aria-label": f("Rename folder"),
		className: o.action
	}, "✎"), /* @__PURE__ */ t.createElement(d, {
		variant: "ghost",
		size: "sm",
		title: w(f("Delete folder")),
		"aria-label": f("Delete folder"),
		disabled: _,
		onClick: (e) => {
			e.stopPropagation(), x();
		},
		className: `${o.action} ${o.actionDanger}`
	}, "🗑︎")), e.count > 0 && /* @__PURE__ */ t.createElement("span", { className: o.count }, e.count)));
}
function p({ node: e, onDone: r }) {
	let { TextInput: i } = n.ui, a = n.i18n.useT(), [s, c] = t.useState(e.name), l = t.useRef(!1), u = (t) => {
		r(), !l.current && n.project.renameFolder(e.path, t);
	};
	return /* @__PURE__ */ t.createElement(i, {
		value: s,
		onChange: c,
		autoFocus: !0,
		onFocus: (e) => e.currentTarget.select(),
		"aria-label": a("Folder name"),
		onClick: (e) => e.stopPropagation(),
		onKeyDown: (e) => {
			e.key === "Enter" ? e.currentTarget.blur() : e.key === "Escape" && (l.current = !0, e.currentTarget.blur());
		},
		onBlur: (e) => u(e.currentTarget.value),
		className: o.nameInput
	});
}
//#endregion
//#region src/index.tsx
var m = "core.folders", h = "safelight.folders.styles";
function g(e) {
	r(e), e.registerStylesheet({
		id: h,
		css: s(e.ui.tokens)
	}), e.registerPanel({
		id: m,
		title: "Folders",
		component: u,
		defaultDock: {
			module: "library",
			direction: "left",
			order: 0,
			width: 240
		}
	});
}
//#endregion
export { m as PANEL_ID, h as STYLESHEET_ID, g as activate };

//# sourceMappingURL=index.js.map