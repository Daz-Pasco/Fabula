import type { Edition } from "@fabula/contracts/catalog";

const languages = new Intl.DisplayNames("en", { type: "language" });

export function languageName({ language }: Pick<Edition, "language">) {
  if (language === "und") return null;

  try {
    return languages.of(language) ?? null;
  } catch {
    return null;
  }
}

export function licenseName({ licenseUrl }: Pick<Edition, "licenseUrl">) {
  if (/\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\//.test(licenseUrl))
    return "CC0 1.0";

  const [, kind, version] =
    /\/\/creativecommons\.org\/licenses\/([a-z-]+)\/(\d\.\d)\//.exec(
      licenseUrl,
    ) ?? [];

  return kind && version
    ? `CC ${kind.toUpperCase()} ${version}`
    : "License terms";
}

export const siteName = (url: string) =>
  new URL(url).hostname.replace(/^www\./, "");

export const editionLabel = (edition: Edition) =>
  [
    languageName(edition),
    edition.publisher,
    edition.year,
    `${edition.pages} pages`,
  ]
    .filter((part) => part !== null)
    .join(" · ");
