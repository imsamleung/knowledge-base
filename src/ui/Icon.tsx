const paths = {
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  back: 'M20 12H5m6-6-6 6 6 6',
  up: 'M12 20V4m-7 7 7-7 7 7',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  bookmark: 'M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4-6 4Z',
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  book: 'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14',
  note: 'M5 3h9l5 5v13H5zM14 3v5h5M9 12h6m-6 4h5',
  layers: 'm12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  system: 'M3 3h18v13H3zM12 16v5m-5 0h10M7 8l2 2-2 2m5 0h4',
  database: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0Zm0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  tools:
    'm4 7 5 5m-5-5-2-4 4 2 2 2-2 2zM14 14l7 7m-7-11a5 5 0 0 1 6-7l-3 3 1 2 3 1 2-3a5 5 0 0 1-7 6L6 21a2 2 0 0 1-3-3Z',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM7 7h1m-1 10h1',
  cloud: 'M7 19a5 5 0 1 1 0-10 6 6 0 0 1 12 1 4.5 4.5 0 0 1-1 9Z',
  link: 'M9 15l6-6m-3-2 2-2a4 4 0 0 1 6 6l-3 3m-5 3-2 2a4 4 0 0 1-6-6l3-3',
  copy: 'M8 8h12v13H8zM4 16V3h12v1',
  done: 'm4 12 5 5L20 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload: 'M12 15V3M7 8l5-5 5 5M4 16v5h16v-5',
  hash: 'M5 9h15M4 15h15M11 3 8 21M17 3l-3 18',
  tag: 'M3 4h9l9 9-8 8-10-10zM8 8h.01',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
  undo: 'm8 4-5 5 5 5M3 9h11a6 6 0 0 1 0 12H9',
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 19,
  solid = false,
}: {
  name: IconName;
  size?: number;
  solid?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function topicIcon(name: string): IconName {
  return Object.hasOwn(paths, name) ? (name as IconName) : 'book';
}
