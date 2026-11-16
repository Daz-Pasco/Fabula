import { handleTextImage } from "@fabula/api/http/texts";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/texts/$textId/$digest/$image")({
  server: {
    handlers: {
      ANY: ({ request, params }) => handleTextImage(request, params),
    },
  },
});
