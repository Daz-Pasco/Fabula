import type {
  AssistantRun,
  ProposalDecision,
} from "@fabula/contracts/assistant";
import { DriveLoader } from "@fabula/ui/components/drive-loader";
import { MessageBubble } from "@fabula/ui/components/message-bubble";
import { runFailureText } from "./failure-text";
import { Markdown } from "./markdown";
import { ProposalCard } from "./proposal-card";
import { RecommendationList } from "./recommendation-list";
import { RunSteps } from "./run-steps";
import { toolLabels } from "./tool-labels";

function describeWork(tools: AssistantRun["tools"]) {
  const current = tools.at(-1);

  return current ? toolLabels[current].busy : "Thinking";
}

function listsOf(recommendations: AssistantRun["recommendations"]) {
  const counts = new Map<string, number>();

  return recommendations.map((recommendation) => {
    const { query, genre, maxPages } = recommendation.filter;
    const filter = JSON.stringify([query, genre, maxPages]);
    const count = (counts.get(filter) ?? 0) + 1;
    counts.set(filter, count);
    return { key: `${filter}:${count}`, recommendation };
  });
}

export function Exchange({
  run: { id, state, failure, input, output, tools, recommendations, proposals },
  isUnconfirmed,
  canDecide,
  onOpenBook,
  onDecide,
}: {
  run: AssistantRun;
  isUnconfirmed: boolean;
  canDecide: boolean;
  onOpenBook: () => void;
  onDecide: (decision: ProposalDecision) => void;
}) {
  const isActive = state === "active";

  return (
    <article className="mb-6 last:mb-0">
      <MessageBubble>{input}</MessageBubble>
      <div className="mt-3 min-w-0">
        {listsOf(recommendations).map(({ key, recommendation }) => (
          <RecommendationList
            key={key}
            recommendation={recommendation}
            onOpenBook={onOpenBook}
          />
        ))}
        {output && recommendations.length ? (
          <p className="mb-1 text-2xs text-muted-foreground">
            Assistant’s comment
          </p>
        ) : null}
        {output ? <Markdown text={output} isWriting={isActive} /> : null}
        {isActive && !output ? (
          <DriveLoader label={describeWork(tools)} />
        ) : null}
        {failure ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {runFailureText[failure]}
          </p>
        ) : null}
        {proposals.map((proposal) => (
          <ProposalCard
            key={proposal.id}
            runId={id}
            proposal={proposal}
            isUnconfirmed={isUnconfirmed}
            isDisabled={!canDecide || state !== "completed"}
            onDecide={onDecide}
          />
        ))}
        {isActive ? null : <RunSteps output={output} tools={tools} />}
      </div>
    </article>
  );
}
