import { PageHeader } from "@fabula/ui/components/page-header";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  notFound,
  stripSearchParams,
} from "@tanstack/react-router";
import { useApp } from "../app/context";
import { pageTitle } from "../app/page-title";
import { Missing } from "../app/route-states";
import {
  readerQuery,
  readerReviewsQuery,
} from "../features/community/community-queries";
import { FriendActions } from "../features/community/friend-actions";
import { ReaderReviews } from "../features/community/reader-reviews";
import { readerSince } from "../features/community/reader-since";
import { pageSearchSchema } from "../shared/page-search";
import { ProfileAvatar } from "../shared/profile-avatar";
import { hasCode } from "../shared/rpc-error";

export const Route = createFileRoute("/_app/readers/$readerId")({
  validateSearch: pageSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({
    context: { orpc, queryClient },
    params: { readerId },
    deps: { page },
  }) => {
    try {
      const [{ name }] = await Promise.all([
        queryClient.query(readerQuery(orpc, readerId)),
        queryClient.query(readerReviewsQuery(orpc, readerId, page)),
      ]);

      return { name };
    } catch (error) {
      if (hasCode(error, "NOT_FOUND")) throw notFound();

      throw error;
    }
  },
  head: ({ loaderData }) => (loaderData ? pageTitle(loaderData.name) : {}),
  component: ReaderPage,
  notFoundComponent: Missing,
});

function ReaderPage() {
  const { readerId } = Route.useParams();
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { orpc } = useApp();
  const { data: reader } = useSuspenseQuery(readerQuery(orpc, readerId));

  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-8">
      <div className="flex min-w-0 items-start gap-4 sm:items-center">
        <ProfileAvatar name={reader.name} className="size-14" />
        <PageHeader
          className="flex-1"
          title={reader.name}
          description={readerSince(reader)}
          action={<FriendActions reader={reader} />}
        />
      </div>
      <ReaderReviews
        reader={reader}
        page={page}
        onPageChange={(next) => void navigate({ search: { page: next } })}
      />
    </div>
  );
}
