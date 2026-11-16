import { handleRpc } from "@fabula/api/http/rpc";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/rpc/$")({
  server: {
    handlers: {
      ANY: ({ request }) => handleRpc(request),
    },
  },
});
