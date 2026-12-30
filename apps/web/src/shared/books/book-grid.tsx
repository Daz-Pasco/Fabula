import type { ReactNode } from "react";

export function BookGrid({
  isPending,
  keepFocus = false,
  children,
}: {
  isPending: boolean;
  keepFocus?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="@container">
      <div
        aria-busy={isPending}
        inert={isPending && !keepFocus}
        className="grid grid-cols-2 gap-x-5 gap-y-8 transition-opacity duration-300 aria-busy:opacity-50 aria-busy:delay-150 @md:grid-cols-3 @2xl:grid-cols-4 @5xl:grid-cols-6"
      >
        {children}
      </div>
    </div>
  );
}
