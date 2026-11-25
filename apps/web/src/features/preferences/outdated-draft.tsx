import { Alert, AlertDescription } from "@fabula/ui/primitives/alert";
import { Button } from "@fabula/ui/primitives/button";

export function OutdatedDraft({
  subject,
  keepEdits,
  discardEdits,
}: {
  subject: string;
  keepEdits: () => void;
  discardEdits: () => void;
}) {
  return (
    <Alert
      variant="warning"
      className="flex animate-fade-up flex-wrap items-center justify-between gap-3"
    >
      <AlertDescription className="text-foreground">
        Your saved {subject} changed while you were editing. Your draft is still
        here.
      </AlertDescription>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={keepEdits}>
          Keep my edits
        </Button>
        <Button variant="outline" size="sm" onClick={discardEdits}>
          Reload saved values
        </Button>
      </div>
    </Alert>
  );
}
