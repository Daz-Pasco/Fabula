import type { Reader } from "@fabula/contracts/community";
import type { ReaderRow } from "./queries/readers";

export function toReader(
  { id, name, since, friendship }: ReaderRow,
  viewerId: string,
): Reader {
  return {
    id,
    name,
    relation: relationOf(id, friendship, viewerId),
    since: since.toISOString(),
  };
}

function relationOf(
  id: string,
  friendship: ReaderRow["friendship"],
  viewerId: string,
): Reader["relation"] {
  if (id === viewerId) return "self";
  if (!friendship) return "none";
  if (friendship.isAccepted) return "friends";

  return friendship.requesterId === viewerId ? "sent" : "received";
}
