import { EmptyState } from "@fabula/ui/components/empty-state";
import { Pagination } from "@fabula/ui/components/pagination";
import { surfaceVariants } from "@fabula/ui/variants/surface";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { useApp } from "../../app/context";
import { LoadFailure } from "../../shared/load-failure";
import { PageSection } from "../../shared/page-section";
import { friendsQuery } from "./community-queries";
import { ReaderRow } from "./reader-row";

export function FriendList({
  page,
  onPageChange,
}: {
  page: number;
  onPageChange: (page: number) => void;
}) {
  const { orpc } = useApp();
  const { data, isError, isFetching, refetch } = useQuery(
    friendsQuery(orpc, page),
  );

  return (
    <PageSection id="friends-title" title="Your friends">
      {isError ? (
        <LoadFailure
          message={
            data
              ? "Could not refresh your friends."
              : "Could not load your friends."
          }
          isRetrying={isFetching}
          onRetry={() => void refetch()}
        />
      ) : null}
      {data?.items.length ? (
        <ul
          aria-labelledby="friends-title"
          className={surfaceVariants({
            padding: "none",
            className: "divide-y divide-border",
          })}
        >
          {data.items.map((reader) => (
            <ReaderRow key={reader.id} reader={reader} />
          ))}
        </ul>
      ) : data ? (
        <EmptyState
          icon={<Users aria-hidden="true" />}
          title="No friends yet"
          description="Find someone you know. Once they accept, their reviews rank higher under Closest to you."
        />
      ) : isError ? null : (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your friends…
        </p>
      )}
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
  );
}
