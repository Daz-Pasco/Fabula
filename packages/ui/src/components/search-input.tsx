import { SearchIcon } from "lucide-react";
import { Input, type InputProps } from "../primitives/input";
import { cn } from "../utils/cn";

export function SearchInput({ className, ...props }: InputProps) {
  return (
    <div className={cn("relative min-w-0 flex-1", className)}>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input type="search" className="pl-8" {...props} />
    </div>
  );
}
