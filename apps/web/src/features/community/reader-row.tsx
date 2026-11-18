import type { Reader } from "@fabula/contracts/community";
import { ProfileAvatar } from "../../shared/profile-avatar";
import { FriendActions } from "./friend-actions";
import { ReaderLink } from "./reader-link";
import { readerSince } from "./reader-since";

const notes: Partial<Record<Reader["relation"], string>> = {
  sent: "Request sent",
  received: "Wants to be your friend",
};

export function ReaderRow({ reader }: { reader: Reader }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <ProfileAvatar name={reader.name} />
        <div className="min-w-0">
          <ReaderLink reader={reader} />
          <p className="text-xs text-muted-foreground">
            {notes[reader.relation] ?? readerSince(reader)}
          </p>
        </div>
      </div>
      <FriendActions reader={reader} />
    </li>
  );
}
