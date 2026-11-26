import type { PersonalDocument } from "@fabula/contracts/reader";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { DocumentActions } from "./document-actions";
import { DocumentCover } from "./document-cover";
import type { DocumentDialogControllers } from "./document-dialog-controllers";
import { DocumentStatus } from "./document-status";

function Heading({
  document,
  children,
}: {
  document: PersonalDocument;
  children: ReactNode;
}) {
  const { title, textId } = document;

  return textId ? (
    <Link
      to="/read/$textId"
      params={{ textId }}
      aria-label={`Open ${title}`}
      className="group/book flex flex-col gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-focus"
    >
      {children}
    </Link>
  ) : (
    <div className="flex flex-col gap-2.5">{children}</div>
  );
}

export function DocumentCard({
  document,
  dialogs,
}: {
  document: PersonalDocument;
  dialogs: DocumentDialogControllers;
}) {
  const { title, author, format } = document;

  return (
    <article className="relative flex min-w-0 flex-col gap-2">
      <Heading document={document}>
        <DocumentCover document={document} />
        <div className="flex flex-col gap-0.5 pr-8">
          <h3
            title={title}
            className="line-clamp-2 text-sm font-medium transition-colors wrap-anywhere group-hover/book:text-link"
          >
            {title}
          </h3>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {author ?? format.toUpperCase()}
          </p>
        </div>
      </Heading>
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-2/3">
        <div className="pointer-events-auto absolute top-full -right-1.5 mt-1.5">
          <DocumentActions document={document} dialogs={dialogs} />
        </div>
      </div>
      <DocumentStatus document={document} />
    </article>
  );
}
