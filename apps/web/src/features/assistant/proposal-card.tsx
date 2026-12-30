import type { Proposal, ProposalDecision } from "@fabula/contracts/assistant";
import { Badge } from "@fabula/ui/primitives/badge";
import { Button } from "@fabula/ui/primitives/button";
import { Card, CardContent, CardFooter } from "@fabula/ui/primitives/card";
import { Check, Library, SlidersHorizontal } from "lucide-react";
import { useRef } from "react";
import {
  LibraryChangeDetails,
  PreferencesChangeDetails,
} from "./proposal-change";
import { useHasPassed } from "./use-has-passed";
import { useRunOutcome } from "./use-run-outcome";

const outcomes = {
  executed: { label: "Approved", variant: "success" },
  already_present: { label: "Already in your library", variant: "muted" },
  rejected: { label: "Rejected", variant: "muted" },
  failed: { label: "Failed", variant: "destructive" },
  expired: { label: "Expired", variant: "muted" },
} as const satisfies Record<Exclude<Proposal["state"], "proposed">, object>;

const clock = new Intl.DateTimeFormat("en-GB", { timeStyle: "medium" });

export function ProposalCard({
  runId,
  proposal: { id, state, summary, expiresAt },
  isUnconfirmed,
  isDisabled,
  onDecide,
}: {
  runId: string;
  proposal: Proposal;
  isUnconfirmed: boolean;
  isDisabled: boolean;
  onDecide: (decision: ProposalDecision) => void;
}) {
  const footer = useRef<HTMLDivElement>(null);
  const isDue = useHasPassed(expiresAt) && state === "proposed";
  const check = useRunOutcome(isDue ? runId : undefined);
  const isAboutInterests = summary.kind === "preferences";
  const Icon = isAboutInterests ? SlidersHorizontal : Library;

  function describeRequest() {
    if (
      isUnconfirmed ||
      check.isPaused ||
      (check.errorUpdateCount > 0 && !check.isSuccess)
    ) {
      return "Could not check whether this change is still pending.";
    }

    return isDue && !check.isSuccess
      ? "Checking whether this change is still pending…"
      : "Confirm change";
  }

  function decide(decision: ProposalDecision["decision"]) {
    footer.current?.focus();
    onDecide({ proposalId: id, decision });
  }

  return (
    <Card size="sm" className="mt-3 animate-fade-up">
      <CardContent className="grid gap-2 text-xs">
        <div className="flex items-center justify-between gap-2 text-2xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Icon aria-hidden="true" className="size-3" />
            {isAboutInterests ? "Reading interests" : "Library"}
          </span>
          {state === "proposed" && !isDue ? (
            <span className="tabular-nums">
              Expires {clock.format(new Date(expiresAt))}
            </span>
          ) : null}
        </div>
        {summary.kind === "preferences" ? (
          <PreferencesChangeDetails change={summary} />
        ) : (
          <LibraryChangeDetails change={summary} />
        )}
      </CardContent>
      <CardFooter
        ref={footer}
        tabIndex={-1}
        aria-live="polite"
        className="flex-wrap justify-between gap-2 rounded-b-xl outline-none focus-visible:ring-3 focus-visible:ring-focus focus-visible:ring-inset"
      >
        {state === "proposed" ? (
          <>
            <span className="text-2xs text-muted-foreground">
              {describeRequest()}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                disabled={isDisabled}
                onClick={() => decide("reject")}
              >
                Reject
              </Button>
              <Button
                size="sm"
                disabled={isDisabled}
                onClick={() => decide("approve")}
              >
                Approve
              </Button>
            </div>
          </>
        ) : (
          <Badge variant={outcomes[state].variant} className="animate-pop-in">
            {state === "executed" ? <Check aria-hidden="true" /> : null}
            {outcomes[state].label}
          </Badge>
        )}
      </CardFooter>
    </Card>
  );
}
