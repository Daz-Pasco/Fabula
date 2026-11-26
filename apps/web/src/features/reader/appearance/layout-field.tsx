import {
  type ReaderSettings,
  readerFlows,
} from "@fabula/contracts/reader/settings";
import { BookOpen, RectangleVertical, ScrollText } from "lucide-react";
import { useIsDesktop } from "../../../shared/use-is-desktop";
import { ChoiceField } from "./choice-field";

type Flow = ReaderSettings["flow"];

const labels = {
  paginated: (
    <>
      <RectangleVertical aria-hidden="true" />1 page
    </>
  ),
  spread: (
    <>
      <BookOpen aria-hidden="true" />2 pages
    </>
  ),
  scrolled: (
    <>
      <ScrollText aria-hidden="true" />
      Scroll
    </>
  ),
};

export function LayoutField({
  value,
  onChange,
}: {
  value: Flow;
  onChange: (flow: Flow) => void;
}) {
  const hasRoom = useIsDesktop("spread");

  return (
    <ChoiceField
      label="Layout"
      choices={readerFlows
        .filter((flow) => hasRoom || flow !== "spread")
        .map((flow) => ({ value: flow, label: labels[flow] }))}
      value={value === "spread" && !hasRoom ? "paginated" : value}
      onChange={onChange}
    />
  );
}
