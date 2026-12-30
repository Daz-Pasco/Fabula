export function ProgressFill({ value }: { value: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-10 origin-left bg-selected transition-[scale,opacity] duration-300 ease-glide"
      style={{ scale: `${value} 1`, opacity: value > 0 ? 1 : 0 }}
    />
  );
}
