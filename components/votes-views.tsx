"use client";

import type { ThemeShare, VoteScope } from "@/lib/types";
import type { VotesMeta } from "@/lib/data/votes";
import type { ProgramAnalysis } from "@/lib/program";
import { BriefBox } from "@/components/brief-box";
import { CompareExplorer } from "@/components/compare-explorer";
import { SingleExplorer } from "@/components/single-explorer";
import { ScopeToggle, useScope } from "@/components/scope";
import { VotesSourceNote } from "@/components/votes-source-note";

type Totals = Record<VoteScope, number>;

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
  totals: Totals;
  meta: VotesMeta;
  analysis: ProgramAnalysis;
}) {
  const scope = useScope();
  return (
    <>
      <ScopeToggle totals={totals} />
      <BriefBox>
        <div>{briefs[scope][0]}</div>
        <div>{briefs[scope][1]}</div>
      </BriefBox>
      <CompareExplorer
        partyId={partyId}
        shares={shares[scope]}
        scope={scope}
        analysis={analysis}
      />
      <VotesSourceNote meta={meta} scope={scope} />
    </>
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
  totals: Totals;
  meta: VotesMeta;
}) {
  const scope = useScope();
  return (
    <>
      <ScopeToggle totals={totals} />
      <BriefBox>
        <div>{briefs[scope]}</div>
      </BriefBox>
      <SingleExplorer
        partyId={partyId}
        shares={shares[scope]}
        kind="votes"
        scope={scope}
      />
      <VotesSourceNote meta={meta} scope={scope} />
    </>
  );
}
