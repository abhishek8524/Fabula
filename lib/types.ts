export type BoardType = "storyboard" | "map" | "steps" | "flow";

export type NodeRole = "problem" | "cause" | "effect" | "fix" | "actor" | "idea";

export interface Panel {
  id: string;
  kind: "panel";
  title: string;
  caption: string;
  emoji?: string;
  characters?: string[];
  mood?: "calm" | "tense" | "happy" | "sad" | "dark" | "epic";
  createdAt: number;
}

export interface MapNode {
  id: string;
  kind: "node";
  label: string;
  role: NodeRole;
  detail?: string;
  createdAt: number;
}

export interface Step {
  id: string;
  kind: "step";
  title: string;
  math?: string;
  explanation?: string;
  createdAt: number;
}

export interface Stage {
  id: string;
  kind: "stage";
  label: string;
  detail?: string;
  owner?: string;
  createdAt: number;
}

export type Item = Panel | MapNode | Step | Stage;

export interface Link {
  id: string;
  from: string; // item id
  to: string; // item id
  label?: string;
}

export interface Gap {
  id: string;
  text: string;
  resolved: boolean;
  createdAt: number;
}

export interface Board {
  id: string;
  title: string;
  type: BoardType;
  summary?: string;
  answer?: string;
  items: Item[];
  links: Link[];
  gaps: Gap[];
  updatedAt: number;
}

export interface FabulaState {
  board: Board | null;
  history: { id: string; title: string; type: BoardType }[];
  lastEvent?: { action: string; at: number; label?: string };
}
