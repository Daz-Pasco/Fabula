import { PageHeader } from "@fabula/ui/components/page-header";
import { noop } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { pageTitle } from "../app/page-title";
import { useSession } from "../app/session";
import {
  libraryLoaderOptions,
  wantToReadQuery,
} from "../features/library/library-query";
import { WantToRead } from "../features/library/want-to-read";
import { ContinueReading } from "../features/reading-room/continue-reading";
import { recentBooksQuery } from "../features/reading-room/recent-books-query";
import { PersonalizeInvitation } from "../features/recommendations/personalize-invitation";
import { recommendationsQuery } from "../features/recommendations/recommendations-query";
import { RecommendedBooks } from "../features/recommendations/recommended-books";

export const Route = createFileRoute("/_app/")({
  loader: async ({ context: { orpc, queryClient } }) => {
    void queryClient.query(recommendationsQuery(orpc)).catch(noop);

    await Promise.all([
      queryClient.query(recentBooksQuery(orpc)).catch(noop),
      queryClient
        .query({ ...wantToReadQuery(orpc), ...libraryLoaderOptions() })
        .catch(noop),
    ]);
  },
  head: () => pageTitle("Overview"),
  component: OverviewPage,
});

function OverviewPage() {
  const { user } = useSession();
  const firstName = user.name.trim().split(/\s+/)[0] || "Reader";

  return (
    <div className="flex min-w-0 flex-col gap-10">
      <PageHeader title={`Welcome back, ${firstName}`} />
      <PersonalizeInvitation />
      <ContinueReading />
      <WantToRead />
      <RecommendedBooks />
    </div>
  );
}
