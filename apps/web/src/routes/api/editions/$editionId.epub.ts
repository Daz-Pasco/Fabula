import { handleEpub } from "@fabula/api/http/editions";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/editions/$editionId/epub")({
  server: {
    handlers: {
      ANY: ({ request, params }) => handleEpub(request, params.editionId),
    },
  },
});
