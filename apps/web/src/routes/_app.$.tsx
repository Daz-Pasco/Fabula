import { createFileRoute, notFound } from "@tanstack/react-router";
import { Missing } from "../app/route-states";

export const Route = createFileRoute("/_app/$")({
  loader: () => {
    throw notFound();
  },
  notFoundComponent: Missing,
});
