import { useId } from "react";

interface AeoLogoMarkProps {
  className?: string;
}

export default function AeoLogoMark({ className = "h-8 w-8 shrink-0" }: AeoLogoMarkProps) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0f766e" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="#0f172a" />
      <path
        d="M20 7.5A12.5 12.5 0 1 0 32.5 20"
        stroke={`url(#${gradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M20 13A7 7 0 1 0 27 20"
        stroke="#2dd4bf"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="29" cy="11" r="3" fill="#38bdf8" />
      <circle cx="20" cy="20" r="2.5" fill="#ffffff" />
    </svg>
  );
}
