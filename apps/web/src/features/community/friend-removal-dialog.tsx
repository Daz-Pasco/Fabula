import type { Reader } from "@fabula/contracts/community";
import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";
import { UserMinus } from "lucide-react";
import { useApp } from "../../app/context";
import { useStayWhileSending } from "../../shared/use-stay-while-sending";
import { useFriendship } from "./use-friendship";

export function FriendRemovalDialog({
  reader: { id, name },
}: {
  reader: Reader;
}) {
  const { orpc } = useApp();
  const { run, isPending, isFailed } = useFriendship(id);

  return (
    <Dialog onOpenChange={useStayWhileSending(orpc.community.friends.key())}>
      <DialogTrigger className={buttonVariants({ variant: "muted" })}>
        <UserMinus aria-hidden="true" />
        Remove friend
        <span className="sr-only">{name}</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {name} from your friends?</DialogTitle>
          <DialogDescription>
            To be friends again, one of you will have to ask and the other to
            accept.
          </DialogDescription>
        </DialogHeader>
        {isFailed ? (
          <p role="alert" className="text-sm text-destructive">
            Could not remove this friend. Try again.
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            className={buttonVariants({ variant: "outline" })}
            disabled={isPending}
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            onClick={() => run({ step: "remove" })}
          >
            <Swap
              state={isPending ? "pending" : "ready"}
              options={{ ready: "Remove", pending: "Removing…" }}
            />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
