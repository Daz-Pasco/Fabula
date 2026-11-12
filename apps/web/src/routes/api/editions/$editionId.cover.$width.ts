import { handleCover } from "@fabula/api/http/editions";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/editions/$editionId/cover/$width")({
  server: {
    handlers: {
      ANY: ({ request, params }) => handleCover(request, params),
    },
  },
});
