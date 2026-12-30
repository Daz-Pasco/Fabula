import type { ReactNode } from "react";

export function MessageBubble({ children }: { children: ReactNode }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] animate-fade-up rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-sm wrap-anywhere whitespace-pre-wrap text-foreground">
      {children}
    </div>
  );
}
