import { handleAuth } from "@fabula/api/http/auth";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      ANY: ({ request }) => handleAuth(request),
    },
  },
});
