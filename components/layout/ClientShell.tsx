"use client";

import { CommandPalette } from "@/components/shared/CommandPalette";
import { ShortcutHelp } from "@/components/shared/ShortcutHelp";

export function ClientShell({
  runs,
}: {
  runs: { id: string; target: string; mode: string; status: string }[];
}) {
  return (
    <>
      <CommandPalette runs={runs} />
      <ShortcutHelp />
    </>
  );
}
