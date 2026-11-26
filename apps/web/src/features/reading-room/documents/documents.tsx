import { FileInput, FileInputDropzone } from "@fabula/ui/components/file-input";
import { Pagination } from "@fabula/ui/components/pagination";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useApp } from "../../../app/context";
import { BookGrid } from "../../../shared/books/book-grid";
import { LoadFailure } from "../../../shared/load-failure";
import { PageSection } from "../../../shared/page-section";
import { DocumentCard } from "./document-card";
import { createDocumentDialogControllers } from "./document-dialog-controllers";
import { DocumentRemovalDialog } from "./document-removal-dialog";
import { DocumentRenameDialog } from "./document-rename-dialog";
import { NoDocuments, UploadButton, UploadStatus } from "./document-upload";
import { documentsQuery } from "./documents-query";
import { uploadRules } from "./upload-problem";
import { useDocumentDrop } from "./use-document-drop";

export function Documents({
  page,
  onPageChange,
}: {
  page: number;
  onPageChange: (page: number) => void;
}) {
  const { orpc } = useApp();
  const [dialogs] = useState(createDocumentDialogControllers);
  const drop = useDocumentDrop(() => {
    if (page !== 1) onPageChange(1);
  });
  const { data, isError, isFetching, refetch } = useQuery(
    documentsQuery(orpc, page),
  );

  return (
    <FileInput {...drop.input}>
      <FileInputDropzone className="block rounded-xl border-0 p-0 outline-offset-8 data-drag-accept:outline-2 data-drag-accept:outline-primary data-drag-accept:outline-dashed data-drag-reject:outline-2 data-drag-reject:outline-destructive data-drag-reject:outline-dashed">
        <PageSection
          id="documents"
          title="Your documents"
          description={`Only you can open them. ${uploadRules}. Drop a file anywhere here.`}
          action={<UploadButton isPending={drop.isPending} />}
        >
          <UploadStatus {...drop} />
          {data?.items.length ? (
            <BookGrid isPending={false}>
              {data.items.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  dialogs={dialogs}
                />
              ))}
            </BookGrid>
          ) : data ? (
            <NoDocuments />
          ) : isError ? null : (
            <p role="status" className="text-sm text-muted-foreground">
              Loading your documents…
            </p>
          )}
          {isError ? (
            <LoadFailure
              message={
                data
                  ? "Could not refresh your documents."
                  : "Could not load your documents."
              }
              isRetrying={isFetching}
              onRetry={() => void refetch()}
            />
          ) : null}
          {data && data.totalPages > 1 ? (
            <Pagination
              className="mt-0"
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              totalPages={data.totalPages}
              onChange={onPageChange}
            />
          ) : null}
        </PageSection>
      </FileInputDropzone>
      <DocumentRenameDialog controller={dialogs.rename} />
      <DocumentRemovalDialog controller={dialogs.remove} />
    </FileInput>
  );
}
