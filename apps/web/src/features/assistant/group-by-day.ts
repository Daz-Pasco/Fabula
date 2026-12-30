import type { AssistantRun } from "@fabula/contracts/assistant";

const sameYear = new Intl.DateTimeFormat("en", {
  month: "long",
  day: "numeric",
});
const otherYear = new Intl.DateTimeFormat("en", { dateStyle: "long" });

function daysAgo(day: Date, now: Date) {
  const midnight = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

  return (midnight(now) - midnight(day)) / 86_400_000;
}

function describeDay(day: Date, now: Date) {
  const days = daysAgo(day, now);

  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";

  return (
    day.getFullYear() === now.getFullYear() ? sameYear : otherYear
  ).format(day);
}

export function groupByDay(runs: readonly AssistantRun[]) {
  const now = new Date();

  return [
    ...Map.groupBy(runs, ({ createdAt }) =>
      describeDay(new Date(createdAt), now),
    ),
  ].map(([day, runs]) => ({ day, runs }));
}
