import type { ReactNode } from "react";

export function CenteredState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="grid min-h-[48vh] place-content-center justify-items-center gap-3 p-8 text-center">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  );
}
