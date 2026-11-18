import { PageHeader } from "@fabula/ui/components/page-header";
import { buttonVariants } from "@fabula/ui/variants/button";
import { noop } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  stripSearchParams,
} from "@tanstack/react-router";
import { pageTitle } from "../app/page-title";
import { useSession } from "../app/session";
import { friendsQuery } from "../features/community/community-queries";
import { FindReader } from "../features/community/find-reader";
import { FriendList } from "../features/community/friend-list";
import { pageSearchSchema } from "../shared/page-search";

export const Route = createFileRoute("/_app/friends")({
  validateSearch: pageSearchSchema,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: ({ context: { orpc, queryClient }, deps: { page } }) =>
    queryClient.query(friendsQuery(orpc, page)).then(noop, noop),
  head: () => pageTitle("Friends"),
  component: FriendsPage,
});

function FriendsPage() {
  const { page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useSession();

  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-8">
      <PageHeader
        title="Friends"
        description="Read what the people you know think of a book."
        action={
          <Link
            to="/readers/$readerId"
            params={{ readerId: user.id }}
            className={buttonVariants({ variant: "outline" })}
          >
            Your reviews
          </Link>
        }
      />
      <FindReader />
      <FriendList
        page={page}
        onPageChange={(next) =>
          void navigate({ search: { page: next }, resetScroll: false })
        }
      />
    </div>
  );
}
