export function Goose({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="LLL Desk">
      <rect x="28" y="28" width="456" height="456" rx="112" fill="#0F172A" />
      <rect x="34" y="34" width="444" height="444" rx="106" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="6" />
      <rect x="116" y="116" width="48" height="280" rx="14" fill="#F8FAFC" />
      <rect x="116" y="348" width="280" height="48" rx="14" fill="#F8FAFC" />
      <rect x="196" y="152" width="48" height="164" rx="14" fill="#38BDF8" />
      <rect x="196" y="268" width="200" height="48" rx="14" fill="#38BDF8" />
      <rect x="276" y="116" width="120" height="120" rx="24" fill="#2DD4BF" />
    </svg>
  );
}

export function Rain({ className = '' }: { className?: string }) {
  return (
    <svg
      width="103"
      height="103"
      viewBox="0 0 103 103"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* LLL Desk rebrand: decorative rain removed, kept as an empty placeholder for compatibility. */}
    </svg>
  );
}
