import { surfaceVariants } from "@fabula/ui/variants/surface";
import type { ReactNode } from "react";

export function ReaderNotice({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={surfaceVariants({
        padding: "sm",
        className:
          "absolute inset-x-4 bottom-9 z-10 md:bottom-4 mx-auto grid max-w-sm animate-fade-up gap-2 text-xs shadow-lg",
      })}
    >
      <strong className="text-label">{title}</strong>
      <p className="text-muted-foreground">{description}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
