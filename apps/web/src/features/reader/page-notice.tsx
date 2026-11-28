import type { Outline } from "@fabula/contracts/reader/outline";
import type { TextPoint } from "@fabula/contracts/reader/text";
import { PositionConflict } from "./position/position-conflict";
import type { useReadingPosition } from "./position/use-reading-position";
import { BackToVoice } from "./speech/back-to-voice";
import { LostPlace, MissingText } from "./text-notices";

export function PageNotice({
  outline,
  place,
  isGone,
  conflict,
  isLost,
  isAwayFromVoice,
  onFocusBook,
  onGo,
  onStay,
  onForgetLost,
  onRejoinVoice,
}: {
  outline: Outline;
  place: TextPoint;
  isGone: boolean;
  conflict: ReturnType<typeof useReadingPosition>["conflict"];
  isLost: boolean;
  isAwayFromVoice: boolean;
  onFocusBook: () => void;
  onGo: (place: TextPoint) => Promise<string>;
  onStay: () => void;
  onForgetLost: () => void;
  onRejoinVoice: () => void;
}) {
  if (isGone) return <MissingText />;

  if (conflict) {
    return (
      <PositionConflict
        outline={outline}
        here={place}
        elsewhere={conflict.elsewhere.at}
        onGo={async () => {
          onFocusBook();

          if ((await onGo(conflict.elsewhere.at)) === "arrived") {
            conflict.accept();
          }
        }}
        onStay={() => {
          onFocusBook();
          onStay();
          conflict.refuse();
        }}
      />
    );
  }

  if (isLost) {
    return (
      <LostPlace
        onClose={() => {
          onFocusBook();
          onForgetLost();
        }}
      />
    );
  }

  return isAwayFromVoice ? (
    <BackToVoice
      onReturn={() => {
        onFocusBook();
        onRejoinVoice();
      }}
    />
  ) : null;
}
