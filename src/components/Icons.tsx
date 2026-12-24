import type { Benefit } from "../content";

export function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7 3v5m10-5v5M3 11h18m-13 5h2m4 0h2" />
    </svg>
  );
}

export function BenefitIcon(props: { icon: Benefit["icon"] }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {props.icon === "book" && (
        <path d="M24 39Q15 33 3 35V9Q16 7 24 13Q33 7 45 9V35Q33 33 24 39V13M9 16l9 2m-9 5 9 2m12-7 9-2m-9 9 9-2" />
      )}
      {props.icon === "conversation" && (
        <path
          d="M10 31q-7-4-7-12a17 14 0 1 1 17 14l-12 6Z M36 19q9 3 9 12l-4 7 2 7-10-4q-7 0-11-4M12 19h1m6 0h1m6 0h1"
          stroke-width="2.1"
        />
      )}
      {props.icon === "sprout" && (
        <path d="M24 43V24Q25 5 44 6Q43 24 24 24Q6 25 5 10Q22 9 24 24M24 24l11-10M24 24l-11-8M10 43q14-9 28 0" />
      )}
    </svg>
  );
}
