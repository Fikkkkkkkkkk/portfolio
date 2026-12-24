// All portfolio copy lives here. The game world only references these ids.

export const profile = {
  name: 'Mohamad Fikri',
  short: 'Fikri',
  tagline: 'CS Undergrad & Web Dev',
  intro:
    "Hi, I'm Fikri — a final-year Computer Science student at Universiti Selangor (UNISEL). I like back ends, relational databases and local-first apps: full-stack web apps in Python and PHP, offline-first Android apps in Kotlin, and cross-platform apps in React Native. I enjoy turning everyday problems into small, useful products.",
  avatar: 'Fikri-cartoon.png',
};

export interface SkillGroup {
  title: string;
  items: string[];
}

export const skills: SkillGroup[] = [
  { title: 'Languages', items: ['Python', 'JavaScript', 'TypeScript', 'PHP', 'Java', 'Kotlin', 'SQL', 'HTML5', 'CSS3'] },
  { title: 'Back end & data', items: ['Flask', 'FastAPI', 'Laravel', 'REST APIs', 'Pandas', 'VADER'] },
  { title: 'Front end & mobile', items: ['Tailwind CSS', 'Bootstrap', 'Chart.js', 'React Native', 'Expo', 'Jetpack Compose', 'Android SDK'] },
  { title: 'Databases', items: ['SQLite', 'MySQL', 'Room'] },
  { title: 'Tools', items: ['Git', 'GitHub', 'VS Code', 'Android Studio', 'Render'] },
  { title: 'Spoken', items: ['Malay (native)', 'English (intermediate)'] },
];

export interface Project {
  id: string;
  title: string;
  summary: string;
  details: string[];
  stack: string[];
  /** Chest in the basement: gold for the highlights. Chests stand left to right in this order. */
  chest: 'wood' | 'gold';
  period?: string;
  repo?: string;
  /** Screenshot path in /public, shown in the project window. */
  image?: string;
  live?: string;
}

// TODO(Fikri): add repo/live links and screenshots where you have them.
export const projects: Project[] = [
  {
    id: 'pagekit',
    title: 'PageKit',
    period: 'Nov 2026 · In development',
    summary: 'A free PDF toolkit for students: 28 tools, no account, no watermarks, and files never leave your own machine.',
    details: [
      'Merge, split, compress, convert to and from Word / PowerPoint / Excel / images, OCR, sign, protect and compare PDFs.',
      'Edit PDF changes the real text and pictures on a page; Redact PDF removes hidden content instead of covering it.',
      'Arabic is a first-class script (editing, watermarks, PDF to Word); OCR reads English, Malay and Arabic.',
      'Batch converts up to 20 files into one ZIP, with honest, cancellable progress; dark mode, phone- and keyboard-friendly.',
    ],
    stack: ['React', 'TypeScript', 'Vite', 'PDF.js', 'Python', 'Flask', 'pypdf', 'Tesseract OCR'],
    chest: 'gold',
    repo: 'https://github.com/Fikkkkkkkkkk/pagekit-pdf-toolkit',
  },
  {
    id: 'financeflow',
    title: 'FinanceFlow',
    period: 'Apr – Jul 2026 · Final-year project',
    summary: 'A financial decision support system with AI-driven insights and a visual dashboard.',
    details: [
      'Tracks budgets across tabs and expenses, with interactive Chart.js analytics.',
      'Sends transaction data to the Google Gemini API for personalised, context-aware spending advice.',
      'Python back end (Flask & FastAPI) on SQLite, styled with Tailwind CSS, deployed live on Render.',
    ],
    stack: ['Python', 'Flask', 'FastAPI', 'SQLite', 'Gemini API', 'Tailwind CSS', 'Render'],
    chest: 'gold',
  },
  {
    id: 'typopulse',
    title: 'TypoPulse',
    period: 'Jul – Aug 2026',
    summary: 'A web-based typing speed test with live performance charts.',
    details: [
      'Client-side typing engine with a custom caret, line scrolling and per-character feedback.',
      'Real-time WPM charting with Chart.js, plus a dashboard of personal bests and test history.',
      'Flask app factory and blueprints, SQLAlchemy, Flask-Login sessions and hashed passwords.',
    ],
    stack: ['Python', 'Flask', 'SQLAlchemy', 'SQLite', 'Tailwind CSS', 'Chart.js', 'JavaScript'],
    chest: 'gold',
  },
  {
    id: 'flashcards',
    title: 'Flashcard Self-Learning App',
    period: 'Jun – Jul 2026',
    summary: 'A cross-platform flashcard app (iOS, Android, web) with spaced repetition.',
    details: [
      'Spaced Repetition System (SRS) schedules reviews.',
      'The Google Gemini API suggests concise answers while you write a card.',
      'React Native with Expo Router and TypeScript, Context API state and theme presets.',
    ],
    stack: ['TypeScript', 'React Native', 'Expo', 'Gemini API'],
    chest: 'wood',
  },
  {
    id: 'fintracker',
    title: 'Personal Finance Tracker (Android)',
    period: 'Ongoing',
    summary: 'A lightweight, offline-first Android app for tracking money — no cloud needed.',
    details: [
      'Local-first: all data stays on the phone in a Room (SQLite) database.',
      'Jetpack Compose UI with dashboards, transaction lists and summaries.',
    ],
    stack: ['Kotlin', 'Jetpack Compose', 'Room', 'Android SDK'],
    chest: 'wood',
  },
  {
    id: 'nlp',
    title: 'NLP Data Extraction Pipeline',
    period: 'Feb – Mar 2026',
    summary: 'An automated pipeline that cleans unstructured text and scores its sentiment.',
    details: [
      'Preprocessing, VADER polarity scoring and feature engineering in Python.',
      'Turns raw text records into structured metrics.',
    ],
    stack: ['Python', 'Pandas', 'VADER'],
    chest: 'wood',
  },
  {
    id: 'carpool',
    title: 'Carpool Matching Web App',
    period: 'Jul – Aug 2025',
    summary: 'A platform matching drivers and passengers, with bookings and ratings.',
    details: [
      'Role-based ride posting, booking management and post-ride ratings.',
      'Authentication, profiles with avatar uploads, CSRF protection and an admin dashboard.',
    ],
    stack: ['PHP', 'MySQL', 'Bootstrap', 'JavaScript'],
    chest: 'wood',
  },
  {
    id: 'pebs',
    title: 'PEBS Management System',
    period: 'May – Jul 2025',
    summary: 'Front-end interfaces and admin workflows for a Laravel management platform.',
    details: [
      'Responsive layouts and administrative workflow design.',
      'Wired the front end to Laravel back-end logic, with form validation.',
    ],
    stack: ['PHP', 'Laravel 10', 'MySQL', 'Bootstrap', 'JavaScript'],
    chest: 'wood',
  },
];

/** Shown by the bookshelves in the study. */
export const education = [
  {
    title: 'Bachelor of Computer Science (Hons.)',
    place: 'Universiti Selangor (UNISEL)',
    period: '2024 – present',
    notes: ['CGPA 3.63', "Dean's List: semesters 2, 3 and 5"],
  },
  {
    title: 'Diploma in Computer Science (Industrial Computing)',
    place: 'Universiti Selangor (UNISEL)',
    period: '2021 – 2024',
    notes: ['CGPA 3.55', "Dean's List: semesters 2 and 6"],
  },
];

export const experience = [
  {
    title: 'Software Developer Intern',
    place: 'AntsBees Sdn. Bhd., Putra Heights',
    period: 'Jan – Mar 2024 · 12 weeks',
    notes: [
      'Built responsive views for the BDI platform with Blade, Bootstrap, CSS and JavaScript.',
      'Connected the UI to Laravel routes and controllers for certificate-eligibility and content workflows.',
      'Worked on dashboard layouts and sign-in screens for administrative record management.',
    ],
  },
];

export interface Achievement {
  /** Set on the robotics award: the humanoid robot in the trophy room shows only that one. */
  robot?: boolean;
  title: string;
  place: string;
  detail?: string;
  team?: string;
  year?: number;
}

export const achievements: Achievement[] = [
  {
    robot: true,
    title: 'Humanoid Football League — AI Robotics Challenge (ARC) 2026',
    place: '2nd Place',
    detail: 'First Class Category',
    team: 'Team Yang Tu (UNISEL)',
    year: 2026,
  },
  { title: 'Top Coder Malaysia Competition', place: '1st Place', detail: 'University level', year: 2025 },
  {
    title: "Dean's List — 5 semesters",
    place: 'Honours',
    detail: 'Bachelor of CS: semesters 2, 3 and 5 · Diploma in CS: semesters 2 and 6',
  },
  {
    title: 'AI in Data Analytics and Prompt Engineering',
    place: 'Certified',
    detail: 'Professional certification · Selangor Digital School & AI Nusantara',
    year: 2023,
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
