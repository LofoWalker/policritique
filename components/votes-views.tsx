"use client";

import type { ScopeTotals, ThemeShare, VoteScope } from "@/lib/types";
import type { VotesMeta } from "@/lib/data/votes";
import type { ProgramAnalysis } from "@/lib/program";
import { BriefBox } from "@/components/brief-box";
import { CompareExplorer } from "@/components/compare-explorer";
import { SingleExplorer } from "@/components/single-explorer";
import { ScopeToggle, useScope } from "@/components/scope";
import { VotesSourceNote } from "@/components/votes-source-note";

function ScopedView({
  totals,
  meta,
  brief,
  children,
}: {
  totals: ScopeTotals;
  meta: VotesMeta;
  brief: (scope: VoteScope) => React.ReactNode;
  children: (scope: VoteScope) => React.ReactNode;
}) {
  const scope = useScope();
  return (
    <>
      <ScopeToggle totals={totals} />
      <BriefBox>{brief(scope)}</BriefBox>
      {children(scope)}
      <VotesSourceNote meta={meta} scope={scope} />
    </>
  );
}

/** Vue « Programme vs votes » : le choix lois / tout pilote brief, camemberts et tableau. */
export function CompareView({
  partyId,
  shares,
  briefs,
  totals,
  meta,
  analysis,
}: {
  partyId: string;
  shares: Record<VoteScope, ThemeShare[]>;
  briefs: Record<VoteScope, [string, string]>;
  totals: ScopeTotals;
  meta: VotesMeta;
  analysis: ProgramAnalysis;
}) {
  return (
    <ScopedView
      totals={totals}
      meta={meta}
      brief={(scope) => (
        <>
          <div>{briefs[scope][0]}</div>
          <div>{briefs[scope][1]}</div>
        </>
      )}
    >
      {(scope) => (
        <CompareExplorer
          partyId={partyId}
          shares={shares[scope]}
          scope={scope}
          analysis={analysis}
        />
      )}
    </ScopedView>
  );
}

/** Vue « Votes » seule. */
export function VotesView({
  partyId,
  shares,
  briefs,
  totals,
  meta,
}: {
  partyId: string;
  shares: Record<VoteScope, ThemeShare[]>;
  briefs: Record<VoteScope, string>;
  totals: ScopeTotals;
  meta: VotesMeta;
}) {
  return (
    <ScopedView
      totals={totals}
      meta={meta}
      brief={(scope) => <div>{briefs[scope]}</div>}
    >
      {(scope) => (
        <SingleExplorer
          partyId={partyId}
          shares={shares[scope]}
          kind="votes"
          scope={scope}
        />
      )}
    </ScopedView>
  );
}
