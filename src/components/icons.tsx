// One set, drawn on a 16px grid with a 1.5px stroke.
const PATHS = {
  menu: 'M2 4h12M2 8h12M2 12h12', close: 'M3.5 3.5l9 9M12.5 3.5l-9 9', search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.3 10.3L14 14',
  star: 'M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z', table: 'M2 3h12v10H2zM2 6.5h12M2 9.8h12M6.5 3v10',
  image: 'M2 3h12v10H2zM2 11l3.5-3.5 3 3L10.5 8.5 14 12M10.5 6h.01', chevron: 'M4 6l4 4 4-4', external: 'M6 3H3v10h10v-3M9 3h4v4M13 3L7.5 8.5',
  up: 'M8 13V3M4 7l4-4 4 4', down: 'M8 3v10M4 9l4 4 4-4', flat: 'M3 8h10',
} as const
export function Icon({ name, size = 16, fill, className = '' }: { name: keyof typeof PATHS; size?: number; fill?: boolean; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`inline-block shrink-0 ${className}`}><path d={PATHS[name]} /></svg>
}
