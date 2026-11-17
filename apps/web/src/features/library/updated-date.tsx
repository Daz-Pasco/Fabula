import { useHydrated } from "@tanstack/react-router";

const onServer = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC" });
const onDevice = new Intl.DateTimeFormat("en-GB");

export function UpdatedDate({ value }: { value: string }) {
  const isHydrated = useHydrated();

  return (
    <time
      className="whitespace-nowrap text-muted-foreground tabular-nums"
      dateTime={value}
    >
      {(isHydrated ? onDevice : onServer).format(new Date(value))}
    </time>
  );
}
