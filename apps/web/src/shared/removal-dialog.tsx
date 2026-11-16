import { Swap } from "@fabula/ui/components/swap";
import { Button } from "@fabula/ui/primitives/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
} from "@fabula/ui/primitives/dialog";
import { buttonVariants } from "@fabula/ui/variants/button";
import type { MutationKey } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useStayWhileSending } from "./use-stay-while-sending";

export function RemovalDialog<Item>({
  controller,
  mutationKey,
  title,
  describe,
  children,
}: {
  controller: DialogProps["controller"];
  mutationKey: MutationKey;
  title: string;
  describe: (item: Item) => string;
  children: (item: Item) => ReactNode;
}) {
  return (
    <Dialog
      controller={controller}
      onOpenChange={useStayWhileSending(mutationKey)}
    >
      <DialogContent<Item> className="sm:max-w-md">
        {({ payload: item }) =>
          item ? (
            <>
              <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{describe(item)}</DialogDescription>
              </DialogHeader>
              {children(item)}
            </>
          ) : null
        }
      </DialogContent>
    </Dialog>
  );
}

const labels = {
  delete: { ready: "Delete", pending: "Deleting…" },
  remove: { ready: "Remove", pending: "Removing…" },
};

export function RemovalForm({
  action,
  conflict,
  failure,
  isPending,
  onConfirm,
}: {
  action: keyof typeof labels;
  conflict?: string | null;
  failure: string | null;
  isPending: boolean;
  onConfirm: () => void;
}) {
  const problem = conflict ?? failure;

  return (
    <form className="grid gap-4" action={onConfirm}>
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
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
          type="submit"
          variant="destructive"
          disabled={isPending}
          focusableWhenDisabled
        >
          <Swap
            state={isPending ? "pending" : "ready"}
            options={labels[action]}
          />
        </Button>
      </DialogFooter>
    </form>
  );
}
