import React from "react";

// Real inline SVG icons (Lucide-style stroke paths, drawn here — no dependency, no emoji).
const PATHS = {
  leaf: <><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 12-10 1 8-1 13-5 15Z"/><path d="M4 21c3-6 7-10 12-12"/></>,
  sprout: <><path d="M12 21v-8"/><path d="M12 13C12 9 9 6 4 6c0 5 3 8 8 7Z"/><path d="M12 11c0-4 3-7 8-7 0 5-3 8-8 7Z"/></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 15-5-5-9 9"/></>,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></>,
  smartphone: <><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></>,
  sparkles: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z"/></>,
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6Z"/>,
  server: <><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></>,
  monitor: <><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></>,
  scale: <><path d="M12 3v18M5 21h14"/><path d="M6 7 3 13a3.5 3.5 0 0 0 6 0L6 7ZM18 7l-3 6a3.5 3.5 0 0 0 6 0l-3-6Z"/><path d="M4 7h16"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/></>,
  bell: <><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 20a2 2 0 0 0 4 0"/></>,
  droplet: <path d="M12 3s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11Z"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></>,
  flask: <><path d="M10 2h4M10 2v6l-5.5 10A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3L14 8V2"/><path d="M7.5 15h9"/></>,
  stethoscope: <><path d="M5 3v6a4 4 0 0 0 8 0V3"/><path d="M5 3H4a1 1 0 0 0-1 1v1h4V4a1 1 0 0 0-1-1H5ZM13 3h-1a1 1 0 0 0-1 1v1h4V4a1 1 0 0 0-1-1h-1Z"/><path d="M9 13v3a5 5 0 0 0 10 0v-1"/><circle cx="19" cy="12" r="2"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/></>,
  pencil: <path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5Z"/>,
  check: <path d="m4 12.5 5 5L20 6.5"/>,
  x: <path d="M5 5l14 14M19 5 5 19"/>,
  download: <><path d="M12 3v12M6 11l6 6 6-6"/><path d="M4 21h16"/></>,
  share: <><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/></>,
  wifi: <><path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10 10 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><path d="M12 20h.01"/></>,
  wifiOff: <><path d="m3 3 18 18"/><path d="M8.6 16a5 5 0 0 1 6.8 0M5.5 12.5a10 10 0 0 1 3.2-2M12 20h.01"/></>,
  languages: <><path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2v3"/><path d="m12 22 5-10 5 10M14.5 17h5"/></>,
  shield: <path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6Z"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></>,
  alert: <><path d="M12 3 2.5 20h19Z"/><path d="M12 10v4M12 17.5h.01"/></>,
  chevronRight: <path d="m9 5 7 7-7 7"/>,
  refresh: <><path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/></>,
  play: <path d="m7 4 13 8-13 8Z"/>,
  pause: <path d="M7 4v16M17 4v16"/>,
  heartPulse: <><path d="M12 20.5S3 15 3 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3.3C21 15 12 20.5 12 20.5Z"/><path d="M4 12h4l2-3 3 6 2-3h5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  eye: <><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  eyeOff: <><path d="m3 3 18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.6 6.9A16.6 16.6 0 0 0 2 12s3.5 6 10 6c1.4 0 2.7-.3 3.8-.8"/></>,
  key: <><circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16 7l3 3M13.5 9.5l2 2"/></>,
  cloud: <path d="M17.5 19a4.5 4.5 0 0 0 .4-9A7 7 0 0 0 4.3 12 3.8 3.8 0 0 0 6 19Z"/>,
  bug: <><rect x="8" y="7" width="8" height="13" rx="4"/><path d="M12 7V4M8 12H3M8 17H4M16 12h5M16 17h4M9 4l3 3 3-3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></>,
};

export function Icon({ name, size = 20, className = "", strokeWidth = 2 }) {
  return (
    <svg className={"icon " + className} width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name] || PATHS.leaf}
    </svg>
  );
}
export default Icon;
