import { Swap } from "@fabula/ui/components/swap";
import { Button, type ButtonProps } from "@fabula/ui/primitives/button";
import { BookmarkPlus, Check } from "lucide-react";
import { useAddBook } from "./use-add-book";

const label = (text: string) => (
  <>
    <BookmarkPlus aria-hidden="true" />
    {text}
  </>
);

const labels = {
  ready: label("Want to read"),
  adding: label("Adding…"),
  failed: label("Try again"),
  saved: (
    <>
      <Check aria-hidden="true" />
      In your library
    </>
  ),
};

export function AddBookButton({
  workId,
  isSaved,
  variant = "default",
  size,
}: {
  workId: string;
  isSaved: boolean;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
}) {
  const { state, add } = useAddBook({ workId, isSaved });

  return (
    <div>
      <Button
        variant={state === "saved" ? "outline" : variant}
        size={size}
        disabled={state === "saved" || state === "adding"}
        focusableWhenDisabled
        onClick={() => add()}
      >
        <Swap state={state} options={labels} />
      </Button>
      {state === "failed" ? (
        <p
          role="alert"
          className="mt-1.5 animate-fade-up text-xs text-destructive"
        >
          Could not add this book. Try again.
        </p>
      ) : null}
    </div>
  );
}
