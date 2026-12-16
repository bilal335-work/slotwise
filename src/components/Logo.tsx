export function Logo({
  size = 24,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="3" fill="var(--teal)" />
      <rect x="6" y="6" width="4" height="4" fill="var(--on-teal)" />
      <rect x="14" y="6" width="4" height="4" fill="var(--on-teal)" />
      <rect x="22" y="6" width="4" height="4" fill="var(--on-teal)" />
      <rect x="6" y="14" width="4" height="4" fill="var(--on-teal)" />
      <rect x="14" y="14" width="4" height="4" fill="var(--on-teal)" />
      <rect x="6" y="22" width="4" height="4" fill="var(--on-teal)" />
      <rect x="14" y="22" width="4" height="4" fill="var(--on-teal)" />
      <rect x="22" y="22" width="4" height="4" fill="var(--on-teal)" />
      <rect x="21" y="13" width="6" height="6" fill="var(--accent)" />
    </svg>
  );
}
