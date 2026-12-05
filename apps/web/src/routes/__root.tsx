import {
  ColorSchemeProvider,
  useColorScheme,
} from "@fabula/ui/components/color-scheme";
import { Toaster } from "@fabula/ui/primitives/toaster";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import type { ReactNode } from "react";
import { Missing } from "../app/route-states";
import type { AppOrpc } from "../app/rpc";
import stylesheetUrl from "../app/styles.css?url";

const contentSecurityPolicy = [
  "img-src 'self' https://lh3.googleusercontent.com",
  "frame-ancestors 'none'",
].join("; ");

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  orpc: AppOrpc;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Fabula" },
    ],
    links: [
      { rel: "stylesheet", href: stylesheetUrl },
      { rel: "icon", href: "/brand/fabula-mark.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/images/apple-touch-icon.png" },
    ],
  }),
  headers: () => ({
    "Cache-Control": "private, no-store",
    Vary: "Cookie",
    "Content-Security-Policy": contentSecurityPolicy,
  }),
  notFoundComponent: Missing,
  shellComponent: RootDocument,
});

const readRequestCookies = createIsomorphicFn()
  .server(() => getRequest().headers.get("cookie"))
  .client(() => null);

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <ColorSchemeProvider cookies={readRequestCookies()}>
      <Document>{children}</Document>
    </ColorSchemeProvider>
  );
}

function Document({ children }: { children: ReactNode }) {
  const { value } = useColorScheme();

  return (
    <html lang="en" data-color-scheme={value}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}
