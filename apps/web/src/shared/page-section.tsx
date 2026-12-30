import type { ReactNode } from "react";

export function PageSection({
  id,
  title,
  description,
  info,
  action,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  info?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const heading = (
    <div className="flex items-center gap-1">
      <h2 id={id} className="text-section">
        {title}
      </h2>
      {info}
    </div>
  );

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-labelledby={id}>
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        {description ? (
          <div className="min-w-0 flex-1 basis-72">
            {heading}
            <div className="mt-0.5 max-w-3xl text-sm text-muted-foreground">
              {description}
            </div>
          </div>
        ) : (
          heading
        )}
        {action}
      </div>
      {children}
    </section>
  );
}
