import { cn } from "@fabula/ui/utils/cn";
import { Star } from "lucide-react";

const places = [1, 2, 3, 4, 5];

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5 text-link">
      <span className="sr-only">Rated {rating} out of 5</span>
      {places.map((place) => (
        <Star
          key={place}
          aria-hidden="true"
          strokeWidth={1.5}
          className={cn(
            "size-4",
            place <= rating ? "fill-current" : "text-muted-foreground",
          )}
        />
      ))}
    </span>
  );
}
