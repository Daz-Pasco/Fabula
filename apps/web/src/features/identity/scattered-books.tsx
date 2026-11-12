import { OpeningBook } from "@fabula/ui/components/opening-book";
import { ScatterItem } from "@fabula/ui/primitives/scatter-item";
import { cn } from "@fabula/ui/utils/cn";
import type { CSSProperties } from "react";

const books: {
  file: string;
  title: string;
  opening: string;
  place: string;
  isOnlyWide?: true;
  size: number;
  tilt: number;
}[] = [
  {
    file: "the-secret-garden",
    title: "The Secret Garden",
    opening:
      "When Mary Lennox was sent to Misselthwaite Manor to live with her uncle everybody said she was the most disagreeable-looking child ever seen.",
    place: "[--x:14] [--y:21] lg:[--x:10] lg:[--y:28]",
    size: 1.13,
    tilt: -7,
  },
  {
    file: "the-picture-of-dorian-gray",
    title: "The Picture of Dorian Gray",
    opening: "The studio was filled with the rich odour of roses…",
    place: "[--x:38] [--y:15] lg:[--x:28] lg:[--y:18]",
    size: 0.81,
    tilt: 5,
  },
  {
    file: "persuasion",
    title: "Persuasion",
    opening:
      "Sir Walter Elliot, of Kellynch Hall, in Somersetshire, was a man who, for his own amusement, never took up any book but the Baronetage…",
    place: "[--x:46] [--y:17]",
    isOnlyWide: true,
    size: 0.99,
    tilt: -4,
  },
  {
    file: "the-moonstone",
    title: "The Moonstone",
    opening:
      "I address these lines—written in India—to my relatives in England.",
    place: "[--x:62] [--y:22] lg:[--x:64] lg:[--y:18]",
    size: 0.82,
    tilt: 7,
  },
  {
    file: "wuthering-heights",
    title: "Wuthering Heights",
    opening:
      "1801.—I have just returned from a visit to my landlord—the solitary neighbour that I shall be troubled with.",
    place: "[--x:87] [--y:16] lg:[--x:89] lg:[--y:18]",
    size: 0.86,
    tilt: -6,
  },
  {
    file: "frankenstein",
    title: "Frankenstein",
    opening:
      "You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.",
    place: "[--x:89] [--y:43]",
    isOnlyWide: true,
    size: 0.85,
    tilt: 8,
  },
  {
    file: "the-awakening",
    title: "The Awakening",
    opening:
      "A green and yellow parrot, which hung in a cage outside the door, kept repeating over and over: “Allez vous-en! Allez vous-en!…”",
    place: "[--x:13] [--y:79] lg:[--x:90] lg:[--y:80]",
    size: 1.14,
    tilt: -6,
  },
  {
    file: "treasure-island",
    title: "Treasure Island",
    opening:
      "Squire Trelawney, Doctor Livesey, and the rest of these gentlemen having asked me to write down the whole particulars about Treasure Island…",
    place: "[--x:37] [--y:86] lg:[--x:60] lg:[--y:83]",
    size: 0.86,
    tilt: 6,
  },
  {
    file: "crime-and-punishment",
    title: "Crime and Punishment",
    opening:
      "On an exceptionally hot evening early in July a young man came out of the garret in which he lodged…",
    place: "[--x:62] [--y:78] lg:[--x:39] lg:[--y:85]",
    size: 1.02,
    tilt: -5,
  },
  {
    file: "the-time-machine",
    title: "The Time Machine",
    opening:
      "The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us.",
    place: "[--x:15] [--y:82]",
    isOnlyWide: true,
    size: 0.81,
    tilt: 7,
  },
  {
    file: "moby-dick",
    title: "Moby Dick",
    opening: "Call me Ishmael.",
    place: "[--x:87] [--y:85] lg:[--x:13] lg:[--y:58]",
    size: 0.81,
    tilt: -7,
  },
];

export function ScatteredBooks() {
  return (
    <ul aria-label="Opening lines">
      {books.map(
        ({ file, title, opening, place, isOnlyWide, size, tilt }, index) => (
          <li
            key={file}
            style={
              {
                "--size": size,
                "--tilt": `${tilt}deg`,
                animationDelay: `${index * 45}ms`,
              } as CSSProperties
            }
            className={cn(
              "absolute top-(--at-y) left-(--at-x) w-[calc(var(--size)*clamp(5.5rem,min(8.7vw,14svh),9.5rem))] -translate-1/2 animate-scatter [--at-x:calc(var(--x)*1vw)] [--at-y:calc(var(--y)*1svh)] transition-[z-index] delay-500 duration-0 hover:z-20 hover:delay-0 has-focus-visible:z-20 has-focus-visible:delay-0 has-data-pressed:z-20 has-data-pressed:delay-0",
              place,
              isOnlyWide && "max-lg:hidden",
            )}
          >
            <ScatterItem className="translate-x-(--moved-x) translate-y-(--moved-y) select-none">
              <div
                className="animate-drift"
                style={{ animationDelay: `${index * -1700}ms` }}
              >
                <OpeningBook
                  className="rotate-(--tilt) [--grow:calc(1.7/var(--size))] [--pull:1] group-hover/volume:translate-x-(--spread) group-hover/volume:scale-(--grow) group-hover/volume:rotate-0 group-focus-visible/volume:translate-x-(--spread) group-focus-visible/volume:scale-(--grow) group-focus-visible/volume:rotate-0 group-data-pressed/volume:translate-x-(--spread) group-data-pressed/volume:scale-(--grow) group-data-pressed/volume:rotate-0 [--spread:calc(50%*var(--grow)+(50-var(--x))*var(--pull)*1vw)] lg:[--grow:calc(1.3/var(--size))] lg:[--pull:0.05]"
                  cover={
                    <img
                      src={`/images/login/${file}.webp`}
                      alt={title}
                      width={320}
                      height={480}
                      loading={isOnlyWide ? "lazy" : undefined}
                      className="size-full object-cover"
                    />
                  }
                >
                  {opening}
                </OpeningBook>
              </div>
            </ScatterItem>
          </li>
        ),
      )}
    </ul>
  );
}
