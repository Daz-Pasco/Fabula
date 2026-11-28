import {
  entryAt,
  type Outline,
  progressOf,
} from "@fabula/contracts/reader/outline";
import { comparePoints, type TextPoint } from "@fabula/contracts/reader/text";
import { Button } from "@fabula/ui/primitives/button";
import { ReaderNotice } from "../reader-notice";

function describePlace(outline: Outline, place: TextPoint) {
  const percent = `${Math.round(progressOf(outline, place) * 100)}%`;
  const entry = entryAt(outline, place);

  return entry ? `${percent}, ${entry.title}` : percent;
}

function describeDistance(elsewhere: TextPoint, here: TextPoint) {
  const distance = comparePoints(elsewhere, here);

  if (distance === 0) return "";

  return distance > 0 ? ", a little further on" : ", a little earlier";
}

export function PositionConflict({
  outline,
  here,
  elsewhere,
  onGo,
  onStay,
}: {
  outline: Outline;
  here: TextPoint;
  elsewhere: TextPoint;
  onGo: () => void;
  onStay: () => void;
}) {
  const saved = describePlace(outline, elsewhere);
  const current = describePlace(outline, here);

  return (
    <ReaderNotice
      title="You also read this book somewhere else"
      description={
        <>
          Saved there: {saved}
          {saved === current ? describeDistance(elsewhere, here) : ""}. You are
          here: {current}.
        </>
      }
    >
      <Button size="xs" onClick={onGo}>
        Go to the saved place
      </Button>
      <Button variant="outline" size="xs" onClick={onStay}>
        Stay here
      </Button>
    </ReaderNotice>
  );
}
