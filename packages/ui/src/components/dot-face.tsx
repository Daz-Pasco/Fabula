import type { ReactNode } from "react";
import { cn } from "../utils/cn";

const dotColors = {
  blue: "bg-primary text-primary-foreground",
  violet: "bg-[oklch(0.52_0.21_292)] text-white",
  pink: "bg-[oklch(0.56_0.21_354)] text-white",
  red: "bg-[oklch(0.56_0.2_27)] text-white",
  orange: "bg-[oklch(0.58_0.15_52)] text-white",
  green: "bg-[oklch(0.52_0.13_152)] text-white",
  teal: "bg-[oklch(0.52_0.09_205)] text-white",
  graphite: "bg-[oklch(0.36_0.01_260)] text-white",
} as const;

export type DotColor = keyof typeof dotColors;

const Eye = ({ x, size = 1 }: { x: number; size?: number }) => (
  <ellipse
    cx={x}
    cy="25"
    rx={3.4 * size}
    ry={4.4 * size}
    fill="currentColor"
    stroke="none"
    className="origin-center animate-blink [transform-box:fill-box]"
  />
);

const eyes = (
  <>
    <Eye x={20} />
    <Eye x={36} />
  </>
);
const smile = <path d="M23 34.5q5 4.5 10 0" />;

const dotFaces = {
  smile: { eyes, mouth: smile },
  calm: { eyes, mouth: <path d="M23.5 35.5h9" /> },
  curious: {
    eyes: (
      <>
        <Eye x={20} />
        <Eye x={36} size={1.35} />
      </>
    ),
    mouth: <circle cx="28" cy="36.5" r="2.2" />,
  },
  wink: {
    eyes: (
      <>
        <Eye x={20} />
        <path d="M32 26.5q4-4 8 0" />
      </>
    ),
    mouth: smile,
  },
  sleepy: {
    eyes: <path d="M16 24.5q4 4 8 0M32 24.5q4 4 8 0" />,
    mouth: <path d="M25 35.5q3 2 6 0" />,
  },
  glasses: {
    eyes: (
      <>
        <Eye x={19} size={0.75} />
        <Eye x={37} size={0.75} />
        <path
          d="M25.6 24q2.4-1.8 4.8 0M12.4 25a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0-13.2 0M30.4 25a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0-13.2 0"
          strokeWidth="2"
        />
      </>
    ),
    mouth: <path d="M23.5 37.5q4.5 3.5 9 0" />,
  },
} satisfies Record<string, { eyes: ReactNode; mouth: ReactNode }>;

export type DotExpression = keyof typeof dotFaces;

export function DotFace({
  color,
  face,
  isBusy = false,
  className,
}: {
  color: DotColor;
  face: DotExpression;
  isBusy?: boolean;
  className?: string;
}) {
  const { eyes, mouth } = dotFaces[face];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "block size-full rounded-full bg-[image:radial-gradient(circle_at_32%_20%,rgb(255_255_255/0.22),transparent_60%)]",
        dotColors[color],
        className,
      )}
    >
      <svg
        viewBox="0 0 56 56"
        role="presentation"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        className={cn(
          "size-full! transition-transform duration-300 ease-glide group-hover/dot:-translate-y-[4%]",
          isBusy && "animate-glance",
        )}
      >
        {eyes}
        <g
          className={cn(
            "transition-opacity duration-200",
            isBusy && "opacity-0",
          )}
        >
          {mouth}
        </g>
      </svg>
    </span>
  );
}
