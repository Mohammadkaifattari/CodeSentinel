import { NextRequest } from "next/server";
import { getRun, listEvents } from "@/lib/persistence/repos";
import { subscribeToRun } from "@/lib/agent/events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * SSE endpoint for live trajectory streaming.
 *
 * On connect it first replays all persisted events for the run, then attaches
 * to the in-process publisher for new events. If the run is already finished,
 * it replays history and closes.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ runId: string }> },
) {
  const { runId } = await params;
  const run = getRun(runId);
  if (!run) {
    return new Response("Not found", { status: 404 });
  }

  const encoder = new TextEncoder();
  let closed = false;
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  function cleanup() {
    if (closed) return;
    closed = true;
    unsubscribe?.();
    if (heartbeat) clearInterval(heartbeat);
    heartbeat = null;
    unsubscribe = null;
  }

  const stream = new ReadableStream({
    start(controller) {
      // Replay persisted history first.
      const events = listEvents(runId);
      for (const event of events) {
        enqueue(controller, encoder, event);
      }

      // Initial keepalive / open comment.
      controller.enqueue(encoder.encode(`: connected\n\n`));

      // If the run is already in a terminal state, close after replay.
      const terminal = [
        "completed",
        "completed_with_errors",
        "failed",
        "cancelled",
      ].includes(run.status);
      if (terminal) {
        cleanup();
        controller.close();
        return;
      }

      // Subscribe to the live in-process event publisher.
      unsubscribe = subscribeToRun(runId, (event) => {
        if (closed) return;
        enqueue(controller, encoder, event);
      });

      heartbeat = setInterval(() => {
        if (!closed && !stream.locked) {
          try {
            controller.enqueue(encoder.encode(`: keepalive\n\n`));
          } catch {
            // ignore
          }
        }
      }, 15000);

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function enqueue(
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  data: unknown,
) {
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
}
