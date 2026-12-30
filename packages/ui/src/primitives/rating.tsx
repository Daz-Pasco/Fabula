import * as Primitive from "@ui-sdk/react/rating";
import { StarIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "../utils/cn";

export function Rating({
  className,
  ...props
}: Omit<ComponentProps<typeof Primitive.Rating>, "className" | "children"> & {
  className?: string;
}) {
  return (
    <Primitive.Rating
      className={cn("-mx-1 flex w-fit items-center", className)}
      {...props}
    >
      <Primitive.RatingItem className="group/star relative cursor-pointer rounded-md p-1 text-muted-foreground transition-colors outline-none has-focus-visible:ring-3 has-focus-visible:ring-focus data-disabled:pointer-events-none data-disabled:opacity-50 data-filled:text-link">
        <StarIcon
          aria-hidden="true"
          strokeWidth={1.5}
          className="size-6 transition-[fill,scale] duration-200 ease-glide group-active/star:scale-90 group-data-filled/star:fill-current"
        />
      </Primitive.RatingItem>
    </Primitive.Rating>
  );
}
