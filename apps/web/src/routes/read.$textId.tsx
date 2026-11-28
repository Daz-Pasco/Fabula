import { noop, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useApp } from "../app/context";
import { pageTitle } from "../app/page-title";
import { requireReader } from "../app/require-reader";
import { ReaderPage } from "../features/reader/reader-page";
import {
  bookmarksQuery,
  positionQuery,
  sectionQuery,
  settingsQuery,
  textQuery,
} from "../features/reader/reader-queries";
import {
  OpeningPublication,
  PublicationFailure,
  PublicationMissing,
} from "../features/reader/reader-states";
import { assistantSettingsQuery } from "../shared/assistant-settings";
import { hasCode } from "../shared/rpc-error";

export const Route = createFileRoute("/read/$textId")({
  ssr: "data-only",
  beforeLoad: ({ context, location }) => requireReader(context, location),
  loader: {
    staleReloadMode: "blocking",
    handler: async ({ context: { orpc, queryClient }, params: { textId } }) => {
      void queryClient.query(bookmarksQuery(orpc, textId)).catch(noop);
      void queryClient.query(assistantSettingsQuery(orpc)).catch(noop);

      async function openBook() {
        const [text, position] = await Promise.all([
          queryClient.query({ ...textQuery(orpc, textId), staleTime: 0 }),
          queryClient.query({
            ...positionQuery(orpc, textId),
            staleTime: 0,
          }),
        ]);
        const { section } = position?.at ?? text.outline.start;

        await queryClient.query(sectionQuery(orpc, text, section));

        return { title: text.title };
      }

      try {
        const [book] = await Promise.all([
          openBook(),
          queryClient.query(settingsQuery(orpc)),
        ]);

        return book;
      } catch (error) {
        if (hasCode(error, "NOT_FOUND")) throw notFound();

        throw error;
      }
    },
  },
  head: ({ loaderData }) => (loaderData ? pageTitle(loaderData.title) : {}),
  component: ReadPage,
  pendingComponent: OpeningPublication,
  errorComponent: PublicationFailure,
  notFoundComponent: PublicationMissing,
});

function ReadPage() {
  const { textId } = Route.useParams();
  const { orpc } = useApp();
  const { data: text } = useSuspenseQuery(textQuery(orpc, textId));
  const { data: saved } = useSuspenseQuery(positionQuery(orpc, textId));

  return (
    <ReaderPage
      key={`${textId} ${text.textDigest}`}
      text={text}
      saved={saved}
    />
  );
}
