import type { Session } from "@fabula/contracts/identity";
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
import { useMutation } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { deleteAccount } from "../../app/account-requests";

export function DeleteAccountDialog({ session }: { session: Session }) {
  const deletion = useMutation({
    mutationFn: () => deleteAccount(session),
  });

  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (open) return;

        if (deletion.isPending) details.cancel();
        else deletion.reset();
      }}
    >
      <DialogTrigger
        className={buttonVariants({
          variant: "destructive",
          className: "self-start sm:self-auto",
        })}
      >
        <Trash2 aria-hidden="true" /> Delete account
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete your account?</DialogTitle>
          <DialogDescription>
            Your account ({session.user.email}), library, reviews, friends,
            reading interests, personal documents, and chat history will be
            permanently deleted. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {deletion.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not delete your account. Try again.
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            className={buttonVariants({ variant: "outline" })}
            disabled={deletion.isPending}
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={deletion.isPending}
            onClick={() => deletion.mutate()}
          >
            <Swap
              state={deletion.isPending ? "deleting" : "ready"}
              options={{
                ready: "Delete permanently",
                deleting: "Deleting…",
              }}
            />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
