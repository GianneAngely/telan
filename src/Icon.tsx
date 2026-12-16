const PATHS = {
  today: 'M5.5 5h13A2.5 2.500 0 0 1 21 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 16.500v-9A2.500 2.500 0 0 1 5.500 5ZM7.500 9.700v.01M12 9.700v.01M16.500 9.700v.01M7.500 14.300v.01M12 14.300v.01M16.500 14.300v.01',
  history: 'M4 5v4.500h4.500M4.400 9.500A8.200 8.200 0 1 1 3.800 13M12 8v4.500l3 2',
  feel: 'M20.500 11.500c0 4.100-3.800 7.500-8.500 7.500-1.100 0-2.200-.2-3.200-.5L4 20.500l1.500-4c-1.300-1.300-2-3-2-5C3.500 7.400 7.300 4 12 4s8.500 3.400 8.500 7.500ZM12 8v4M12 15v.01',
  patients: 'M9 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.500c.5-4 3-6 6.500-6s6 2 6.500 6M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.200c2 .8 3.200 2.600 3.500 5.300',
  more: 'M4 7h16M4 12h16M4 17h16',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20c.6-4 3.500-6 7.500-6s6.900 2 7.500 6',
  bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15ZM10 20.500h4',
  swap: 'M4 8.500h14M14.500 5 18 8.500 14.500 12M20 15.500H6M9.500 12 6 15.500 9.500 19',
  install: 'M12 4v10.500M7.500 10.500 12 15l4.500-4.500M5 19.500h14',
  info: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 11v5M12 8v.01',
  reset: 'M20 5v4.500h-4.500M19.600 9.500A8.200 8.200 0 1 0 20.200 13',
  phone: 'M6 3.500h3l1.500 4.500-2 1.500a12 12 0 0 0 6 6l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4 5.700 2 2 0 0 1 6 3.500Z',
  home: 'M4 11.500 12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5',
  clinic: 'M5 4.500h14v15H5ZM12 8.500v7M8.500 12h7',
  back: 'M19 12H5.500M11.500 5.500 5 12l6.500 6.500',
  next: 'M9.500 5.500 16 12l-6.500 6.500',
  close: 'M6 6l12 12M18 6 6 18',
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

/** One tappable line of a list. */
export function Row({ icon, title, note, onClick }: { icon?: IconName; title: string; note?: string; onClick: () => void }) {
  return (
    <li>
      <button className="line" onClick={onClick}>
        {icon && <Icon name={icon} />}
        <span><strong>{title}</strong>{note && <span>{note}</span>}</span>
        <Icon name="next" />
      </button>
    </li>
  )
}
