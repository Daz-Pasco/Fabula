import type { Reader } from "@fabula/contracts/community";
import { Button } from "@fabula/ui/primitives/button";
import { UserPlus } from "lucide-react";
import { FriendRemovalDialog } from "./friend-removal-dialog";
import { useFriendship } from "./use-friendship";

export function FriendActions({ reader }: { reader: Reader }) {
  const { run, isPending, isFailed } = useFriendship(reader.id);
  const add = () => run({ step: "add" });
  const remove = () => run({ step: "remove" });
  const sending = { disabled: isPending, focusableWhenDisabled: true };

  if (reader.relation === "self") return null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {isFailed ? (
        <p role="alert" className="text-sm text-destructive">
          Could not update this friendship. Try again.
        </p>
      ) : null}
      {reader.relation === "none" ? (
        <Button {...sending} onClick={add}>
          <UserPlus aria-hidden="true" />
          Add friend
          <span className="sr-only">{reader.name}</span>
        </Button>
      ) : null}
      {reader.relation === "sent" ? (
        <Button variant="outline" {...sending} onClick={remove}>
          Cancel request
          <span className="sr-only">to {reader.name}</span>
        </Button>
      ) : null}
      {reader.relation === "received" ? (
        <>
          <Button {...sending} onClick={add}>
            Accept
            <span className="sr-only">{reader.name}</span>
          </Button>
          <Button variant="outline" {...sending} onClick={remove}>
            Decline
            <span className="sr-only">{reader.name}</span>
          </Button>
        </>
      ) : null}
      {reader.relation === "friends" ? (
        <FriendRemovalDialog reader={reader} />
      ) : null}
    </div>
  );
}
