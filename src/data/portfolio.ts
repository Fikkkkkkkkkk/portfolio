// All portfolio copy lives here. The game world only references these ids.

export const profile = {
  name: 'Mohamad Fikri',
  short: 'Fikri',
  tagline: 'CS Undergrad & Web Dev',
  intro:
    // TODO(Fikri): personalise this intro.
    "Hi, I'm Fikri — a Computer Science undergraduate who builds web apps with Python, Flask and modern front-end tools. I like turning everyday problems into small, useful products, and I'm always learning something new.",
  avatar: 'Fikri-cartoon.png',
};

export interface SkillGroup {
  title: string;
  items: string[];
}

export const skills: SkillGroup[] = [
  { title: 'Back end', items: ['Python', 'Flask', 'SQL', 'SQLite', 'MySQL'] },
  { title: 'Front end', items: ['HTML', 'CSS', 'JavaScript', 'Tailwind CSS'] },
  { title: 'Tools', items: ['Git'] },
];

export interface Project {
  id: string;
  title: string;
  summary: string;
  details: string[];
  stack: string[];
  chest: 'wood' | 'gold';
  repo?: string;
  /** Screenshot path in /public, shown in the project window. */
  image?: string;
  live?: string;
}

// TODO(Fikri): replace summaries/details with your own words and add repo/live links.
export const projects: Project[] = [
  {
    id: 'finance',
    title: 'Personal Finance Tracker DSS',
    summary: 'A personal finance tracker with decision-support features and Gemini-powered insights.',
    details: ['Flask web app backed by SQLite.', 'Integrates the Gemini API.', 'Deployed on Render.'],
    stack: ['Flask', 'SQLite', 'Gemini API', 'Render'],
    chest: 'gold',
  },
  {
    id: 'typopulse',
    title: 'TypoPulse',
    summary: 'A Flask web app with data visualised through Chart.js dashboards.',
    details: ['Flask back end with SQLite storage.', 'Styled with Tailwind CSS v3.', 'Charts built with Chart.js.'],
    stack: ['Flask', 'SQLite', 'Tailwind v3', 'Chart.js'],
    chest: 'wood',
  },
  {
    id: 'antigravity',
    title: 'Antigravity Cards',
    summary: 'A cross-platform mobile app built with Expo and React Native.',
    details: ['Written in TypeScript with Expo / React Native.', 'Integrates the Gemini API.'],
    stack: ['Expo', 'React Native', 'TypeScript', 'Gemini API'],
    chest: 'wood',
  },
  {
    id: 'penang',
    title: 'Penang Aesthetic Trail',
    summary: 'A static multi-page portal about Penang.',
    details: ['Static multi-page website.'],
    stack: ['Static site', 'Multi-page'],
    chest: 'wood',
  },
  {
    id: 'library',
    title: '3D Virtual Library Portfolio',
    summary: 'A portfolio presented as a 3D virtual library.',
    details: ['An earlier take on presenting work as an explorable space.'],
    stack: ['3D', 'Web'],
    chest: 'gold',
  },
];

// TODO(Fikri): confirm/complete your education details (shown by the bookshelf).
export const education = [
  {
    title: 'Computer Science (undergraduate)',
    place: 'Universiti Selangor (UNISEL)',
    period: '',
    notes: [] as string[],
  },
];

export const achievements = [
  {
    title: 'ARC 2026 Humanoid Football Challenge',
    place: '2nd Place',
    category: 'First Class Category',
    team: 'Team Yang Tu (UNISEL)',
    year: 2026,
  },
];

export const contact = {
  github: 'https://github.com/Fikkkkkkkkkk',
  githubHandle: 'Fikkkkkkkkkk',
  linkedin: 'https://www.linkedin.com/in/mohamadfikri',
  // Fill in to show an Email button in the Contact modal.
  email: '',
  // Path in /public (e.g. 'Fikri-CV.pdf') or a URL. Leave empty to hide the CV button.
  cv: '',
  internship: {
    status: 'Internship',
    detail: '15 weeks, starting 21 December 2026',
  },
};

/** Hotbar / station ids. Order = hotbar slot order (keys 1–5). */
export const stations = [
  { id: 'home', label: 'Home', hint: 'Living area' },
  { id: 'skills', label: 'Skills', hint: 'Workbench & anvil' },
  { id: 'projects', label: 'Projects', hint: 'Storage chests (basement)' },
  { id: 'achievements', label: 'Achievements', hint: 'Trophy shelf' },
  { id: 'contact', label: 'Contact', hint: 'Desk & mailbox' },
] as const;

export type StationId = (typeof stations)[number]['id'];
