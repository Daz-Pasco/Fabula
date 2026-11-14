import type { Proposal, ProposalDecision } from "@fabula/contracts/assistant";
import type { Transaction } from "@fabula/db/connection";
import { ConflictError } from "@fabula/db/errors";
import { NotFoundError } from "../../platform/failures";
import { applyChange } from "./apply-change";
import { toProposal } from "./projections";
import { hasActionExpired, lockAction, saveDecision } from "./queries/actions";

type Locked = NonNullable<Awaited<ReturnType<typeof lockAction>>>;
type Outcome = Pick<Locked["action"], "state" | "summary">;

class ExpiredError extends Error {
  override name = "ExpiredError";
}

async function execute(
  transaction: Transaction,
  userId: string,
  { id, change, summary }: Locked["action"],
): Promise<Outcome> {
  try {
    return await transaction.transaction(async (savepoint) => {
      const outcome = await applyChange(savepoint, userId, change);

      if (await hasActionExpired(savepoint, id)) throw new ExpiredError();

      return { summary, ...outcome };
    });
  } catch (error) {
    if (error instanceof ExpiredError) return { state: "expired", summary };
    if (error instanceof ConflictError || error instanceof NotFoundError) {
      return { state: "failed", summary };
    }

    throw error;
  }
}

export async function decideAction(
  transaction: Transaction,
  userId: string,
  { proposalId, decision }: ProposalDecision,
): Promise<Proposal> {
  const locked = await lockAction(transaction, userId, proposalId);

  if (!locked) throw new NotFoundError();

  const { action, runState } = locked;

  if (action.state !== "proposed") return toProposal(action, runState);
  if (runState === "active") throw new ConflictError();

  async function settle(): Promise<Outcome> {
    const { summary } = action;

    if (
      runState !== "completed" ||
      (await hasActionExpired(transaction, action.id))
    ) {
      return { state: "expired", summary };
    }

    return decision === "reject"
      ? { state: "rejected", summary }
      : execute(transaction, userId, action);
  }

  const outcome = await settle();
  await saveDecision(transaction, action.id, outcome);

  return toProposal({ ...action, ...outcome }, runState);
}
