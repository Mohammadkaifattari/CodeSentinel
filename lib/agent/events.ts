import { EventEmitter } from "node:events";
import type { RunEvent } from "@/lib/domain/run";

/**
 * In-process publisher for live run events.
 *
 * The run engine emits events as the pipeline executes. Each event is
 * persisted to SQLite (so a reload never loses history) and then broadcast to
 * all open SSE subscribers for that run.
 *
 * Uses a plain node:events EventEmitter keyed by runId. No message broker —
 * a single Next.js process holds the emitter in memory.
 */

const emitter = new EventEmitter();
emitter.setMaxListeners(0); // unlimited — controlled in-process broadcast
const SUBSCRIBE_EVENT = "codesentinel:event";

export type EventListener = (event: RunEvent) => void;

/** Subscribe to live events for a run; returns an unsubscribe function. */
export function subscribeToRun(runId: string, listener: EventListener): () => void {
  const handler = (event: RunEvent) => {
    if (event.runId === runId) listener(event);
  };
  emitter.on(SUBSCRIBE_EVENT, handler);
  return () => emitter.off(SUBSCRIBE_EVENT, handler);
}

/** Broadcast a persisted event to all subscribers. */
export function publishEvent(event: RunEvent): void {
  emitter.emit(SUBSCRIBE_EVENT, event);
}
