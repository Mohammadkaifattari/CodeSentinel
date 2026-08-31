import { NextRequest, NextResponse } from "next/server";
import { getFinding, insertReview } from "@/lib/persistence/repos";
import type { Review } from "@/lib/domain/finding";

export const runtime = "nodejs";

const ACTIONS = ["accept", "dismiss", "flag_for_discussion"] as const;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ findingId: string }> },
) {
  const { findingId } = await params;
  const finding = getFinding(findingId);
  if (!finding) {
    return NextResponse.json({ error: "Finding not found" }, { status: 404 });
  }

  let body: { action?: string; note?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = body.action;
  if (!action || !(ACTIONS as readonly string[]).includes(action)) {
    return NextResponse.json(
      { error: `action must be one of: ${ACTIONS.join(", ")}` },
      { status: 400 },
    );
  }

  const review: Review = {
    id: 0,
    findingId,
    action: action as Review["action"],
    note: typeof body.note === "string" ? body.note : null,
    reviewer: "local",
    createdAt: Date.now(),
  };

  try {
    insertReview(review);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Failed to save review: ${message}` }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
