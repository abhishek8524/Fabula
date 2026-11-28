import { EventEmitter } from "events";
import type {
  Board,
  BoardType,
  FabulaState,
  Gap,
  Item,
  MapNode,
  NodeRole,
  Panel,
  Stage,
  Step,
} from "./types";

type Store = {
  boards: Map<string, Board>;
  activeId: string | null;
  lastEvent?: FabulaState["lastEvent"];
  emitter: EventEmitter;
};

// Survive Next.js hot reloads and share one store across route handlers.
const g = globalThis as unknown as { __fabula?: Store };
if (!g.__fabula) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(100);
  g.__fabula = { boards: new Map(), activeId: null, emitter };
}
const store = g.__fabula;

const uid = () => Math.random().toString(36).slice(2, 10);
const norm = (s: string) => s.trim().toLowerCase();

export function getState(): FabulaState {
  const board = store.activeId ? store.boards.get(store.activeId) ?? null : null;
  return {
    board,
    history: [...store.boards.values()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((b) => ({ id: b.id, title: b.title, type: b.type })),
    lastEvent: store.lastEvent,
  };
}

export function subscribe(fn: (s: FabulaState) => void) {
  store.emitter.on("change", fn);
  return () => store.emitter.off("change", fn);
}

function touch(action: string, label?: string) {
  const b = active();
  if (b) b.updatedAt = Date.now();
  store.lastEvent = { action, at: Date.now(), label };
  store.emitter.emit("change", getState());
}

function active(): Board | null {
  return store.activeId ? store.boards.get(store.activeId) ?? null : null;
}

function requireBoard(): Board {
  const b = active();
  if (!b) throw new Error("No board yet. Call start_board first.");
  return b;
}

function labelOf(item: Item): string {
  if (item.kind === "panel" || item.kind === "step") return item.title;
  return item.label;
}

function findItem(b: Board, ref: string): Item | undefined {
  const r = norm(ref);
  return (
    b.items.find((i) => i.id === ref) ??
    b.items.find((i) => norm(labelOf(i)) === r) ??
    b.items.find((i) => norm(labelOf(i)).includes(r) || r.includes(norm(labelOf(i))))
  );
}

// ---------- Actions ----------

export function startBoard(input: { title: string; type: BoardType; summary?: string }) {
  const board: Board = {
    id: uid(),
    title: input.title,
    type: input.type,
    summary: input.summary,
    items: [],
    links: [],
    gaps: [],
    updatedAt: Date.now(),
  };
  store.boards.set(board.id, board);
  store.activeId = board.id;
  touch("start_board", input.title);
  return board;
}

export function switchBoard(ref: string) {
  const r = norm(ref);
  const b =
    store.boards.get(ref) ??
    [...store.boards.values()].find((x) => norm(x.title).includes(r) || r.includes(norm(x.title)));
  if (!b) throw new Error(`No board matching "${ref}".`);
  store.activeId = b.id;
  touch("switch_board", b.title);
  return b;
}

export function addPanel(input: Omit<Panel, "id" | "kind" | "createdAt">) {
  const b = requireBoard();
  const panel: Panel = { id: uid(), kind: "panel", createdAt: Date.now(), ...input };
  b.items.push(panel);
  touch("add_panel", panel.title);
  return panel;
}

export function addNode(input: { label: string; role: NodeRole; detail?: string }) {
  const b = requireBoard();
  const existing = findItem(b, input.label);
  if (existing && existing.kind === "node") {
    existing.role = input.role;
    if (input.detail) existing.detail = input.detail;
    touch("update_node", existing.label);
    return existing;
  }
  const node: MapNode = { id: uid(), kind: "node", createdAt: Date.now(), ...input };
  b.items.push(node);
  touch("add_node", node.label);
  return node;
}

export function addStage(input: { label: string; detail?: string; owner?: string }) {
  const b = requireBoard();
  const prev = [...b.items].reverse().find((i) => i.kind === "stage");
  const stage: Stage = { id: uid(), kind: "stage", createdAt: Date.now(), ...input };
  b.items.push(stage);
  if (prev) b.links.push({ id: uid(), from: prev.id, to: stage.id });
  touch("add_stage", stage.label);
  return stage;
}

export function addStep(input: { title: string; math?: string; explanation?: string }) {
  const b = requireBoard();
  const step: Step = { id: uid(), kind: "step", createdAt: Date.now(), ...input };
  b.items.push(step);
  touch("add_step", step.title);
  return step;
}

export function connect(input: { from: string; to: string; label?: string }) {
  const b = requireBoard();
  const ensure = (ref: string) =>
    findItem(b, ref) ?? addNode({ label: ref, role: b.type === "map" ? "idea" : "idea" });
  const from = ensure(input.from);
  const to = ensure(input.to);
  const link = { id: uid(), from: from.id, to: to.id, label: input.label };
  b.links.push(link);
  touch("connect", `${labelOf(from)} → ${labelOf(to)}`);
  return link;
}

export function setAnswer(answer: string) {
  const b = requireBoard();
  b.answer = answer;
  touch("set_answer", answer);
  return b;
}

export function flagGap(text: string) {
  const b = requireBoard();
  const gap: Gap = { id: uid(), text, resolved: false, createdAt: Date.now() };
  b.gaps.push(gap);
  touch("flag_gap", text);
  return gap;
}

export function resolveGap(ref: string) {
  const b = requireBoard();
  const r = norm(ref);
  const gap =
    b.gaps.find((g) => g.id === ref) ??
    b.gaps.find((g) => !g.resolved && (norm(g.text).includes(r) || r.includes(norm(g.text))));
  if (!gap) throw new Error(`No open gap matching "${ref}".`);
  gap.resolved = true;
  touch("resolve_gap", gap.text);
  return gap;
}

export function setSummary(summary: string) {
  const b = requireBoard();
  b.summary = summary;
  touch("set_summary", summary);
  return b;
}

export function removeItem(ref: string) {
  const b = requireBoard();
  const item = findItem(b, ref);
  if (!item) throw new Error(`Nothing on the board matches "${ref}".`);
  b.items = b.items.filter((i) => i.id !== item.id);
  b.links = b.links.filter((l) => l.from !== item.id && l.to !== item.id);
  touch("remove_item", labelOf(item));
  return item;
}

export function undo() {
  const b = requireBoard();
  const last = [...b.items].sort((a, c) => c.createdAt - a.createdAt)[0];
  if (!last) throw new Error("Board is empty.");
  return removeItem(last.id);
}

export function resetAll() {
  store.boards.clear();
  store.activeId = null;
  touch("reset");
}

// Plain-text description so the voice agent can summarize / reason about the board.
export function describeBoard(): string {
  const b = active();
  if (!b) return "No board yet.";
  const name = (id: string) => {
    const i = b.items.find((x) => x.id === id);
    return i ? labelOf(i) : "?";
  };
  const lines: string[] = [`Board: "${b.title}" (type: ${b.type})`];
  if (b.summary) lines.push(`Summary: ${b.summary}`);
  b.items.forEach((i, idx) => {
    if (i.kind === "panel")
      lines.push(`Panel ${idx + 1}: ${i.title} — ${i.caption}${i.characters?.length ? ` [${i.characters.join(", ")}]` : ""}`);
    if (i.kind === "node") lines.push(`${i.role.toUpperCase()}: ${i.label}${i.detail ? ` — ${i.detail}` : ""}`);
    if (i.kind === "step") lines.push(`Step ${idx + 1}: ${i.title}${i.math ? ` | ${i.math}` : ""}${i.explanation ? ` — ${i.explanation}` : ""}`);
    if (i.kind === "stage") lines.push(`Stage ${idx + 1}: ${i.label}${i.owner ? ` (owner: ${i.owner})` : ""}${i.detail ? ` — ${i.detail}` : ""}`);
  });
  b.links.forEach((l) => lines.push(`LINK: ${name(l.from)} → ${name(l.to)}${l.label ? ` (${l.label})` : ""}`));
  if (b.answer) lines.push(`ANSWER: ${b.answer}`);
  const open = b.gaps.filter((g) => !g.resolved);
  if (open.length) lines.push(`OPEN GAPS: ${open.map((g) => g.text).join("; ")}`);
  return lines.join("\n");
}

// Dispatcher used by the HTTP API (and therefore by the MCP server).
export function dispatch(action: string, args: Record<string, any> = {}) {
  switch (action) {
    case "start_board":
      return startBoard(args as any);
    case "switch_board":
      return switchBoard(args.ref);
    case "add_panel":
      return addPanel(args as any);
    case "add_node":
      return addNode(args as any);
    case "add_stage":
      return addStage(args as any);
    case "add_step":
      return addStep(args as any);
    case "connect":
      return connect(args as any);
    case "set_answer":
      return setAnswer(args.answer);
    case "flag_gap":
      return flagGap(args.text);
    case "resolve_gap":
      return resolveGap(args.ref);
    case "set_summary":
      return setSummary(args.summary);
    case "remove_item":
      return removeItem(args.ref);
    case "undo":
      return undo();
    case "reset":
      return resetAll();
    case "describe":
      return describeBoard();
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}
