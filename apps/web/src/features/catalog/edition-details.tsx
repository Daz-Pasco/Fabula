import type { Edition } from "@fabula/contracts/catalog";
import { PageSection } from "../../shared/page-section";
import { Attribution } from "./attribution";
import { EditionFact } from "./edition-fact";
import { languageName } from "./edition-names";
import { EditionSelect } from "./edition-select";

const MISSING = "Not available";

export function EditionDetails({
  edition,
  editions,
  onChoose,
}: {
  edition: Edition;
  editions: Edition[];
  onChoose: (editionId: string) => void;
}) {
  return (
    <PageSection
      id="edition-details-title"
      title="Edition details"
      action={
        editions.length > 1 ? (
          <EditionSelect
            editions={editions}
            value={edition.id}
            onChange={onChoose}
          />
        ) : null
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
        <EditionFact term="Publisher">{edition.publisher}</EditionFact>
        <EditionFact term="Edition year">{edition.year ?? MISSING}</EditionFact>
        <EditionFact term="Language">
          {languageName(edition) ?? MISSING}
        </EditionFact>
        <EditionFact term="Estimated pages">{edition.pages}</EditionFact>
        {edition.isbn ? (
          <EditionFact term="ISBN">{edition.isbn}</EditionFact>
        ) : null}
        <Attribution edition={edition} />
      </dl>
    </PageSection>
  );
}
