const base = "https://fabula.invalid";

export function safeRedirect(target: string | undefined) {
  const url = target ? URL.parse(target, base) : null;

  if (
    url?.origin !== base ||
    url.pathname.startsWith("//") ||
    /^\/(login|api)(\/|$)/i.test(url.pathname)
  ) {
    return "/";
  }

  return url.pathname + url.search + url.hash;
}
