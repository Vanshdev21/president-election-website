export const ICON_PATHS: Record<string, string> = {
  code: "M8 6 2 12l6 6M16 6l6 6-6 6M14 4l-4 16",
  cube: "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10",
  btc: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 7h4.5a2.5 2.5 0 0 1 0 5H9zm0 5h5a2.5 2.5 0 0 1 0 5H9zM9 7v10M11 5v2M13 5v2M11 17v2M13 17v2",
  wifi: "M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01",
  chip: "M6 6h12v12H6zM10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4",
  bot: "M12 2v4M5 8h14v11H5zM9 13h.01M15 13h.01M9 16h6M2 12v3M22 12v3",
  laptop: "M4 5h16v11H4zM2 19h20",
  users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M17 11a3 3 0 1 0 0-6M21 20a6 6 0 0 0-4-5.6",
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  git: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
  mentor: "M12 3 2 8l10 5 10-5zM6 10v5c0 2 3 4 6 4s6-2 6-4v-5",
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
