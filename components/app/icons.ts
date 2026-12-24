/** 24×24 stroke icons used by the navigation. */
export const ICONS = {
  home: "M3 12h4l3-7 4 14 2-7h5",
  students: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-4 3-6 6.5-6s5.9 2 6.5 6M16 4.500a3.5 3.5 0 0 1 0 6.500M18 14.500c2 .8 3.2 2.6 3.5 5.5",
  attendance: "M4 5h16v15H4zM4 9.500h16M8 3v4M16 3v4M8.5 14.500l2.5 2.5 4.5-4.5",
  feedback: "M4 5h16v11H11l-5 4v-4H4zM8.5 10.500h7",
  materials: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  announcements: "M4 10v4h3l8 4V6l-8 4zM18.5 9.500c1 1.5 1 3.5 0 5",
  groups: "M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM19 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM11 8l-5 8M13 8l5 8M7.5 18.500h9",
  codes: "M8 15a4 4 0 1 1 3.5-6H21v4h-3v2h-3v-2h-3.500A4 4 0 0 1 8 15z",
  join: "M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 20c.6-4 3-6 6.5-6 1.5 0 2.8.4 3.8 1M18 14v6M15 17h6",
  curriculum: "M4 5c3-1 6-.5 8 1 2-1.5 5-2 8-1v13c-3-1-6-.5-8 1-2-1.5-5-2-8-1zM12 6v13",
  settings: "M4 7h9M17 7h3M15 4.500v5M4 17h3M11 17h9M9 14.500v5",
  map: "M6 20c0-5 12-4 12-9S6 9 6 4",
  checkin: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2",
  lesson: "M8 11V8a4 4 0 0 1 8 0v3M6 11h12v9H6z",
  account: "M12 11.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.7-3.8 3.2-5.5 7-5.500s6.3 1.7 7 5.5",
  practice: "M4 14a8 8 0 0 1 14-5.300M20 10a8 8 0 0 1-14 5.300M18.500 4v5h-5M5.500 20v-5h5",
  quiz: "M6 3h12v18H6zM9 8.500l1.200 1.200L12.500 7.500M15 9h.01M9 14.500l1.200 1.200 2.300-2.200M15 15h.01",
  grades: "M4 20V10M10 20V4M16 20v-7M21 20H3",
  search: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20",
  more: "M5 12h.01M12 12h.01M19 12h.01",
} as const;
export type IconName = keyof typeof ICONS;
