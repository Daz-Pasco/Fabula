import type { OtherReview } from "@fabula/contracts/community";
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
import { Flag } from "lucide-react";
import { useApp } from "../../app/context";
import { useOperation } from "../../shared/use-operation";
import { useStayWhileSending } from "../../shared/use-stay-while-sending";

export function ReportDialog({
  review: { id, author },
}: {
  review: OtherReview;
}) {
  const { orpc } = useApp();
  const report = useOperation({
    send: (change: { id: string }, operationId) =>
      orpc.community.reviews.report.call({ ...change, operationId }),
    affects: orpc.community.reviews.key(),
    mutationKey: orpc.community.reviews.report.key(),
  });

  return (
    <Dialog
      onOpenChange={useStayWhileSending(orpc.community.reviews.report.key())}
    >
      <DialogTrigger
        aria-label={`Report the review by ${author.name}`}
        title="Report"
        className={buttonVariants({
          variant: "muted",
          size: "icon-sm",
          className: "-mt-1 -mr-1",
        })}
      >
        <Flag aria-hidden="true" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report this review?</DialogTitle>
          <DialogDescription>
            For insults, advertising or spoilers without a warning. You will not
            see it again, and {author.name} will not know it was you.
          </DialogDescription>
        </DialogHeader>
        {report.isFailed ? (
          <p role="alert" className="text-sm text-destructive">
            Could not report this review. Try again.
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            className={buttonVariants({ variant: "outline" })}
            disabled={report.isPending}
          >
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            disabled={report.isPending}
            focusableWhenDisabled
            onClick={() => report.run({ id })}
          >
            <Swap
              state={report.isPending ? "pending" : "ready"}
              options={{ ready: "Report", pending: "Reporting…" }}
            />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
