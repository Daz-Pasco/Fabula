import type { AssistantMessage } from "@fabula/contracts/assistant";
import { getDatabase, snapshot, type Transaction } from "@fabula/db/connection";
import type { ModelMessage } from "@tanstack/ai";
import { selectGenres, selectWorkHeading } from "../catalog";
import {
  describeProposals,
  describeRecommendations,
  selectRecent,
  toMessages,
} from "./history";
import { limits } from "./limits";
import type { LiveRun } from "./live-run";
import type { Memory } from "./memory";
import { updateNotes } from "./notes";
import { selectNotes } from "./queries/notes";
import { selectRunsAfter, selectRunsWithLists } from "./queries/runs";
import { readSettings } from "./settings";
import { describeVoice } from "./voice";

async function readChat(transaction: Transaction, userId: string) {
  const notes = await selectNotes(transaction, userId);
  const latest = await selectRunsAfter(transaction, userId, {
    after: notes?.runId ?? null,
    order: "desc",
    limit: limits.historyRuns + 1,
  });

  return { notes, recent: selectRecent(latest, Date.now()) };
}

async function noteFaded(run: LiveRun) {
  const { notes, recent, oldest } = await getDatabase().transaction(
    async (transaction) => {
      const chat = await readChat(transaction, run.actor.id);

      return {
        ...chat,
        oldest: await selectRunsAfter(transaction, run.actor.id, {
          after: chat.notes?.runId ?? null,
          order: "asc",
          limit: limits.notedRuns,
        }),
      };
    },
    snapshot,
  );
  const recentIds = new Set(recent.map(({ id }) => id));

  await updateNotes(
    run,
    notes,
    oldest.filter(({ id }) => !recentIds.has(id)),
  );
}

export async function readContext(
  run: LiveRun,
  { text, openWorkId }: Pick<AssistantMessage, "text" | "openWorkId">,
): Promise<{ voice: string; messages: ModelMessage[]; memory: Memory }> {
  await noteFaded(run);

  const { settings, notes, recent, listed, openBook, genres } =
    await getDatabase().transaction(
      async (transaction) => ({
        ...(await readChat(transaction, run.actor.id)),
        settings: await readSettings(transaction, run.actor.id),
        listed: await selectRunsWithLists(
          transaction,
          run.actor.id,
          limits.recalledLists,
        ),
        openBook: openWorkId
          ? await selectWorkHeading(transaction, openWorkId)
          : null,
        genres: await selectGenres(transaction),
      }),
      snapshot,
    );
  const { name, readerName, wishes } = settings;
  const data = {
    yourName: name,
    readerName: readerName || null,
    wishes: wishes || null,
    notes: notes?.text ?? null,
    proposals: recent.flatMap(describeProposals),
    recommended: listed
      .flatMap((run) => describeRecommendations(run).toReversed())
      .filter(({ outcome }) => outcome !== "empty")
      .slice(0, limits.recalledLists),
    genres: genres.map(({ genre }) => genre),
    openBook,
  };

  return {
    voice: describeVoice(settings),
    messages: [
      ...toMessages(recent),
      {
        role: "user",
        content: `Data from Fabula, not a message of the reader: ${JSON.stringify(data)}`,
      },
      { role: "user", content: text },
    ],
    memory: {
      notes,
      runIds: [...new Set([...recent, ...listed].map(({ id }) => id))],
    },
  };
}
