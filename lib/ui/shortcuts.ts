export interface ShortcutDef {
  keys: string;
  label: string;
  scopes: ("global" | "run" | "findings")[];
}

export const SHORTCUTS: ShortcutDef[] = [
  { keys: "Ctrl+K", label: "Open command palette", scopes: ["global"] },
  { keys: "?", label: "Open shortcut reference", scopes: ["global"] },
  { keys: "j", label: "Move down (next item)", scopes: ["findings", "run"] },
  { keys: "k", label: "Move up (previous item)", scopes: ["findings", "run"] },
  { keys: "Enter", label: "Open selected item", scopes: ["findings", "run"] },
  { keys: "Esc", label: "Close overlay / deselect", scopes: ["global"] },
  { keys: "g f", label: "Go to findings", scopes: ["global"] },
  { keys: "g r", label: "Go to run", scopes: ["global"] },
  { keys: "g c", label: "Go to comparison", scopes: ["global"] },
  { keys: "1", label: "Filter severity: critical", scopes: ["findings"] },
  { keys: "2", label: "Filter severity: high", scopes: ["findings"] },
  { keys: "3", label: "Filter severity: medium", scopes: ["findings"] },
  { keys: "4", label: "Filter severity: low", scopes: ["findings"] },
  { keys: "/", label: "Focus trajectory search", scopes: ["run"] },
  { keys: "e", label: "Export trajectory as JSONL", scopes: ["run"] },
];
