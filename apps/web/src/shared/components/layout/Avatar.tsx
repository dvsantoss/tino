export function Avatar({ name }: { name: string }) {
  return (
    <div
      role="img"
      aria-label={name}
      className="flex size-8 items-center justify-center rounded-full border border-line bg-surface-active text-[13px]"
    >
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}
