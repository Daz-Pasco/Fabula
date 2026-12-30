import { posix } from "node:path";

function decode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function resolveLink(from: string, link: string) {
  const [path = "", anchor = ""] = link.split("#", 2);

  return {
    path: path ? posix.join(posix.dirname(from), decode(path)) : from,
    anchor: decode(anchor),
  };
}
