import {
  keepPreviousData,
  useInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useApp } from "../../app/context";
import { useIsDesktop } from "../../shared/use-is-desktop";
import { shelfQuery, shelfSize } from "../preferences/shelf-query";
import { openingShelf } from "./opening-shelf";
import { WallPlace } from "./wall-place";

const columns = 6;
const rows = shelfSize / columns;

const places = Array.from({ length: shelfSize }, (_, place) => ({
  place,
  distance: Math.hypot(
    (place % columns) - (columns - 1) / 2,
    Math.floor(place / columns) - (rows - 1) / 2,
  ),
}))
  .toSorted((left, right) => left.distance - right.distance)
  .map(({ place }) => place);

export function CoverWall({ genres }: { genres: string[] }) {
  const { orpc } = useApp();
  const hasWall = useIsDesktop("lg");
  const catalog = useSuspenseQuery(orpc.catalog.genres.queryOptions());
  const opening = useInfiniteQuery({
    ...shelfQuery(orpc, openingShelf(catalog.data)),
    enabled: hasWall,
  });
  const chosen = useInfiniteQuery({
    ...shelfQuery(orpc, { kind: "genres", genres }),
    enabled: hasWall && genres.length > 0,
    placeholderData: keepPreviousData,
  });
  const matches = genres.length ? (chosen.data?.works ?? []) : [];
  const matching = new Set(matches.map(({ id }) => id));
  const works = [
    ...matches,
    ...(opening.data?.works ?? []).filter(({ id }) => !matching.has(id)),
  ];

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden max-lg:hidden lg:sticky lg:top-0 lg:h-svh"
    >
      <div className="absolute top-1/2 left-1/2 grid w-[118%] min-w-240 -translate-x-[46%] -translate-y-1/2 -rotate-6 grid-cols-6 gap-5">
        {Array.from({ length: shelfSize }, (_, place) => {
          const turn = places.indexOf(place);
          const work = works[turn];

          return (
            <div key={`place-${place + 1}`} className="relative aspect-2/3">
              {work ? (
                <WallPlace
                  work={work}
                  isChosen={matching.has(work.id)}
                  turn={turn}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
