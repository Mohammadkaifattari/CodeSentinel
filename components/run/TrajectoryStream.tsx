"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { RunEvent } from "@/lib/domain/run";
import { EventRow } from "./EventRow";
import { EventInspector } from "./EventInspector";
import { Download } from "lucide-react";

export function TrajectoryStream({
  runId,
  initialEvents,
  live,
}: {
  runId: string;
  initialEvents: RunEvent[];
  live: boolean;
}) {
  const router = useRouter();
  const [events, setEvents] = useState<RunEvent[]>(initialEvents);
  const [follow, setFollow] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(() =>
    resolveHashSelectedIndex(initialEvents),
  );
  const scrollRef = useRef<HTMLDivElement>(null);
  const knownIds = useRef<Set<number>>(new Set(initialEvents.map((e) => e.id)));

  const selectedEvent = useMemo(
    () => (selectedIndex >= 0 && selectedIndex < events.length ? events[selectedIndex] : null),
    [selectedIndex, events],
  );

  // SSE with auto-reconnect and exponential backoff
  useEffect(() => {
    if (!live) return;
    let es: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    const MAX_DELAY = 30000;

    function connect() {
      es = new EventSource(`/api/runs/${runId}/stream`);

      es.onmessage = (msg) => {
        try {
          const evt = JSON.parse(msg.data) as RunEvent;
          if (knownIds.current.has(evt.id)) return;
          knownIds.current.add(evt.id);
          setEvents((prev) => [...prev, evt]);
        } catch {
          // ignore malformed events / keepalives
        }
      };

      es.onerror = () => {
        es?.close();
        const delay = Math.min(1000 * 2 ** attempt, MAX_DELAY);
        attempt++;
        retryTimeout = setTimeout(connect, delay);
      };

      es.onopen = () => {
        attempt = 0;
      };
    }

    connect();

    return () => {
      es?.close();
      if (retryTimeout) clearTimeout(retryTimeout);
    };
  }, [runId, live]);

  // Auto-scroll to bottom when new events arrive
  useEffect(() => {
    if (!follow) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [events, follow]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
    setFollow(atBottom);
  }

  // Export function (stable reference for keyboard handler)
  const exportJsonl = useCallback(() => {
    const lines = events.map((e) =>
      JSON.stringify({
        sequence: e.sequence,
        kind: e.kind,
        timestamp: new Date(e.timestamp).toISOString(),
        agent: e.agent,
        phase: e.phase,
        summary: e.summary,
        payload: e.payload,
      }),
    );
    const blob = new Blob([lines.join("\n")], { type: "application/x-ndjson" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codesentinel-${runId}-events.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }, [events, runId]);

  // Scroll helper (stable reference)
  const scrollToIndex = useCallback((index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const rows = el.querySelectorAll("[data-event-row]");
    rows[index]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  // Two-key shortcut state (g then f/r/c)
  const pendingG = useRef(false);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Two-key shortcuts: g then f/r/c
      if (pendingG.current) {
        pendingG.current = false;
        if (e.key === "f") { e.preventDefault(); router.push(`/runs/${runId}/findings`); return; }
        if (e.key === "r") { e.preventDefault(); router.push(`/runs/${runId}`); return; }
        if (e.key === "c") { e.preventDefault(); router.push("/compare"); return; }
        return;
      }

      switch (e.key) {
        case "g":
          e.preventDefault();
          pendingG.current = true;
          setTimeout(() => { pendingG.current = false; }, 1000);
          break;
        case "j":
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, events.length - 1));
          break;
        case "k":
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case "Enter":
          e.preventDefault();
          // selectedEvent is derived from selectedIndex; just scroll into view
          scrollToIndex(selectedIndex);
          break;
        case "Escape":
          e.preventDefault();
          setSelectedIndex(-1);
          break;
        case "/":
          e.preventDefault();
          scrollRef.current?.scrollTo({ top: 0 });
          break;
        case "e":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            exportJsonl();
          }
          break;
      }
    },
    [events, selectedIndex, exportJsonl, scrollToIndex, router, runId],
  );

  // Scroll to selected row when selectedIndex changes via j/k
  useEffect(() => {
    if (selectedIndex >= 0) {
      scrollToIndex(selectedIndex);
    }
  }, [selectedIndex, scrollToIndex]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="flex flex-1 min-h-0">
      {/* Event list */}
      <div className="flex-1 min-w-0 flex flex-col relative">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto"
        >
          {events.length === 0 ? (
            <p className="px-4 py-6 font-mono text-[var(--text-mono-sm)] text-foreground-faint">
              waiting for events…
            </p>
          ) : (
            events.map((e, i) => (
              <div
                key={e.id}
                id={`event-${e.sequence}`}
                data-event-row
                onClick={() => {
                  setSelectedIndex(i);
                }}
                className={`cursor-pointer transition-colors duration-150 ${
                  selectedIndex === i ? "bg-accent/5 border-l-2 border-accent" : ""
                }`}
              >
                <EventRow event={e} />
              </div>
            ))
          )}
        </div>

        {/* Floating controls */}
        <div className="absolute bottom-4 right-4 flex items-center gap-2">
          <button
            onClick={exportJsonl}
            className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface shadow-sm px-3 py-1.5 text-ui text-foreground hover:border-accent transition-colors"
            title="Export as JSONL (e)"
          >
            <Download size={14} strokeWidth={1.5} />
            Export
          </button>
          {!follow && live && (
            <button
              onClick={() => {
                setFollow(true);
                scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
              }}
              className="rounded-md border border-border-strong bg-surface shadow-sm px-3 py-1.5 text-ui text-foreground hover:border-accent transition-colors"
            >
              Jump to live
            </button>
          )}
        </div>
      </div>

      {/* Inspector panel */}
      {selectedEvent && (
        <EventInspector
          event={selectedEvent}
          onClose={() => {
            setSelectedIndex(-1);
          }}
        />
      )}
    </div>
  );
}

function resolveHashSelectedIndex(events: RunEvent[]): number {
  if (typeof window === "undefined") return -1;
  const hash = window.location.hash;
  if (!hash.startsWith("#event-")) return -1;
  const sequence = Number(hash.replace("#event-", ""));
  if (!Number.isFinite(sequence)) return -1;
  const index = events.findIndex((e) => e.sequence === sequence);
  return index >= 0 ? index : -1;
}
