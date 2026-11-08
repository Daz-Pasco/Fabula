export function languageOf(tag: string | null | undefined) {
  try {
    return (
      Intl.getCanonicalLocales((tag ?? "").trim().replaceAll("_", "-"))[0] ??
      "und"
    );
  } catch {
    return "und";
  }
}
