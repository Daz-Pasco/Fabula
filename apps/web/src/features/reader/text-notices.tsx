import { Button } from "@fabula/ui/primitives/button";
import { buttonVariants } from "@fabula/ui/variants/button";
import { Link } from "@tanstack/react-router";
import { ReaderNotice } from "./reader-notice";

export function LostPlace({ onClose }: { onClose: () => void }) {
  return (
    <ReaderNotice
      title="The text of this book changed"
      description="Your last place was not saved in time, and it cannot be found in the new text."
    >
      <Button size="xs" onClick={onClose}>
        Continue here
      </Button>
    </ReaderNotice>
  );
}

export function MissingText() {
  return (
    <ReaderNotice
      title="This text is no longer available"
      description="You can finish the pages that are already here. Your place in them is no longer saved."
    >
      <Link to="/reader" className={buttonVariants({ size: "xs" })}>
        Back to Reader
      </Link>
    </ReaderNotice>
  );
}
