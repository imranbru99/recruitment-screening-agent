import type { OverlapResult } from "@/lib/scoring";
import { explainOverlap } from "@/lib/scoring";

export function OverlapPanel({
  enabled,
  scored,
  storedScore,
  result,
}: {
  enabled: boolean;
  scored: boolean;
  storedScore: number;
  result: OverlapResult;
}) {
  if (!enabled) {
    return (
      <p className="banner-ok">
        Overlap scoring is turned off. Required skills stay on the role, and the stored score stays hidden until an admin enables scoringEnabled.
      </p>
    );
  }
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted">{explainOverlap(result)}</p>
      <p className="text-sm">
        Stored score: {scored ? storedScore : "not scored yet"}. Optional skills are excluded. A low score never sets the status to rejected.
      </p>
      {result.requiredCount > 0 ? (
        <ul className="grid gap-1 text-sm">
          {result.matched.map((name) => (
            <li key={name}>Matched: {name}</li>
          ))}
          {result.missing.map((name) => (
            <li key={name}>Missing: {name}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
