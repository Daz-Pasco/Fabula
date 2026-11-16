import type { Edition } from "@fabula/contracts/catalog";
import { EditionFact } from "./edition-fact";
import { licenseName, siteName } from "./edition-names";

function OutsideLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline">
      {children}
    </a>
  );
}

export function Attribution({ edition }: { edition: Edition }) {
  return (
    <>
      <EditionFact term="Source">
        <OutsideLink href={edition.sourceUrl}>
          {siteName(edition.sourceUrl)}
        </OutsideLink>
      </EditionFact>
      <EditionFact term="License">
        <OutsideLink href={edition.licenseUrl}>
          {licenseName(edition)}
        </OutsideLink>
      </EditionFact>
      <EditionFact term="Rights" className="col-span-full max-w-prose">
        {edition.rightsNote}
      </EditionFact>
    </>
  );
}
