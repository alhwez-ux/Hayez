import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    "aria-hidden": true,
    ...props,
  };
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M16 16.5 20.2 20.7" strokeLinecap="round" />
    </svg>
  );
}

export function IconPin(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" strokeLinejoin="round" />
      <circle cx="12" cy="11" r="1.8" />
    </svg>
  );
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M16.5 14.5A6.5 6.5 0 0 1 9.2 6 6.2 6.2 0 1 0 16.5 14.5Z" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="3.4" />
      <path strokeLinecap="round" d="M12 3.5v1.8M12 18.7v1.8M3.5 12h1.8M18.7 12h1.8M6 6l1.3 1.3M16.7 16.7 18 18M18 6l-1.3 1.3M7.3 16.7 6 18" />
    </svg>
  );
}

export function IconExternal(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 7H7.5A2.5 2.5 0 0 0 5 9.5v7A2.5 2.5 0 0 0 7.5 19h7a2.5 2.5 0 0 0 2.5-2.5V15" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 5h6v6M19 5l-8 8" />
    </svg>
  );
}

export function IconWifi(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M5 10.2c4-3.6 10-3.6 14 0M7.6 13c2.6-2.2 6.2-2.2 8.8 0M10.2 15.8c1.1-.9 2.5-.9 3.6 0" />
      <circle cx="12" cy="18.2" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconPool(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M4 15c1.4 1.2 2.6 1.2 4 0s2.6-1.2 4 0 2.6 1.2 4 0 2.6-1.2 4 0M4 19c1.4 1.2 2.6 1.2 4 0s2.6-1.2 4 0 2.6 1.2 4 0 2.6-1.2 4 0M8 14V6.5M8 6.5c1.6 0 2.4-1.2 4-1.2" />
    </svg>
  );
}

export function IconView(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 16.5 8.5 11l3.2 3.2L16 9.5l4.5 5" />
      <path strokeLinecap="round" d="M4 19h16" />
    </svg>
  );
}

export function IconCancel(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="7.2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.8 12.2 2.1 2.1 4.3-4.6" />
    </svg>
  );
}

export function IconKitchen(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 10h11l-1 8H6L5 10Z" />
      <path strokeLinecap="round" d="M8 10V7M12 10V7M16.5 8.5v8" />
    </svg>
  );
}

export function IconBreakfast(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M6 9h8v5a4 4 0 0 1-8 0V9ZM14 10h2.2a2.2 2.2 0 0 1 0 4.4H14M8 19h5" />
    </svg>
  );
}

export function IconBeach(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M12 19V8" />
      <path strokeLinejoin="round" d="M12 8c2.8-2.2 6-.4 6.5 2.2C14.8 11 12 8 12 8Z" />
      <path strokeLinecap="round" d="M4 19h16" />
    </svg>
  );
}

export function IconFamily(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="9" r="2" />
      <circle cx="15.5" cy="8.2" r="1.6" />
      <path strokeLinecap="round" d="M4.8 18c.4-2.4 1.8-3.6 3.2-3.6S11 15.6 11.4 18M12.2 18c.3-2 1.4-3.1 2.6-3.1 1.3 0 2.4 1.1 2.8 3.1" />
    </svg>
  );
}

export function IconParking(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="4.5" width="14" height="15" rx="3" />
      <path strokeLinecap="round" d="M9.2 16.5v-8H12a2.2 2.2 0 0 1 0 4.4H9.2" />
    </svg>
  );
}

export function IconGym(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M6 9v6M18 9v6M4 10.5v3M20 10.5v3M6 12h12" />
    </svg>
  );
}

export function IconInstall(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinecap="round" d="M12 4.5v9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.2 10.2 3.8 3.8 3.8-3.8" />
      <path strokeLinecap="round" d="M5 15.5v2.2A1.8 1.8 0 0 0 6.8 19.5h10.4a1.8 1.8 0 0 0 1.8-1.8v-2.2" />
    </svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path strokeLinecap="round" d="M8 4v3M16 4v3M4 10h16" />
    </svg>
  );
}

export function IconSpark(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path strokeLinejoin="round" d="M12 3.8 13.6 9l5.2.4-4 3.4 1.3 5.1L12 15.2 8 17.9l1.3-5.1-4-3.4 5.2-.4L12 3.8Z" />
    </svg>
  );
}
