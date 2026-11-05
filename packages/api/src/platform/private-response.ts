function secure(response: Response, cacheControl: string) {
  const headers = new Headers(response.headers);

  headers.set("Cache-Control", cacheControl);
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(response.body, { status: response.status, headers });
}

export function privateResponse(response: Response) {
  const secured = secure(response, "private, no-store");

  secured.headers.append("Vary", "Cookie");

  return secured;
}

export function privateFileResponse(response: Response) {
  return secure(response, "private, max-age=31536000, immutable");
}
