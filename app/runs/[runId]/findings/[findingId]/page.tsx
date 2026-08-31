import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getRun,
  getFinding,
  listTracedSteps,
  listReviews,
} from "@/lib/persistence/repos";
import { FindingDetail } from "@/components/findings/FindingDetail";

export const dynamic = "force-dynamic";

export default async function FindingDetailPage({
  params,
}: {
  params: Promise<{ runId: string; findingId: string }>;
}) {
  const { runId, findingId } = await params;
  const run = getRun(runId);
  if (!run) notFound();
  const finding = getFinding(findingId);
  if (!finding || finding.runId !== runId) notFound();

  const tracedSteps = listTracedSteps(finding.id);
  const reviews = listReviews(finding.id);

  return (
    <div className="p-8 max-w-[64rem] mx-auto">
      <div className="mb-5">
        <Link
          href={`/runs/${runId}/findings`}
          className="text-ui text-foreground-muted hover:text-accent transition-colors"
        >
          ← All findings
        </Link>
      </div>
      <FindingDetail
        finding={finding}
        tracedSteps={tracedSteps}
        runId={runId}
        reviews={reviews}
      />
    </div>
  );
}
