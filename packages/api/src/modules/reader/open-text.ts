import type { ReadableText } from "@fabula/contracts/reader";
import type { Transaction } from "@fabula/db/connection";
import { ORPCError } from "@orpc/server";
import { NotFoundError } from "../../platform/failures";
import { selectEditionHeading } from "../catalog";
import { lockText, selectText } from "./queries/texts";

type TextRow = NonNullable<Awaited<ReturnType<typeof selectText>>>;

async function describeSource(
  transaction: Transaction,
  { editionId, document }: Pick<TextRow, "editionId" | "document">,
): Promise<Pick<ReadableText, "title" | "authors" | "source"> | undefined> {
  if (document) {
    return {
      title: document.title,
      authors: document.author ? [document.author] : [],
      source: { kind: "personal", documentId: document.id },
    };
  }

  const heading =
    editionId && (await selectEditionHeading(transaction, editionId));

  if (!heading) return;

  const { workId, title, authors } = heading;

  return { title, authors, source: { kind: "catalog", editionId, workId } };
}

export async function openText(
  transaction: Transaction,
  userId: string,
  id: string,
): Promise<ReadableText> {
  const row = await selectText(transaction, userId, id);

  if (!row) throw new NotFoundError();

  const { editionId, document, ...text } = row;
  const heading = await describeSource(transaction, { editionId, document });

  if (!heading) throw new NotFoundError();

  return { ...text, ...heading };
}

export async function holdText(
  transaction: Transaction,
  userId: string,
  id: string,
  digest: string,
) {
  await lockText(transaction, id);

  return openVersion(transaction, userId, id, digest);
}

export async function openVersion(
  transaction: Transaction,
  userId: string,
  id: string,
  digest: string,
) {
  const text = await openText(transaction, userId, id);

  if (text.digest !== digest) throw new ORPCError("TEXT_VERSION_CHANGED");

  return text;
}
