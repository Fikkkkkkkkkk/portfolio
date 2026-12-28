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

// Newest first; one basement chest each. Public repos only, except FinanceFlow (final-year project, no repo link).
export const projects: Project[] = [
  {
    id: 'protopad',
    title: 'ProtoPad',
    period: 'Dec 2026',
    summary: 'A circuit simulator in the browser: wire a board and parts on a canvas, write an Arduino sketch or Python, and watch it run — no hardware needed.',
    details: [
      "Compiled sketches run on an emulator of the board's real chip (Arduino Uno / Nano / Mega, Raspberry Pi Pico, ESP32), so libraries such as Servo and NeoPixel work as on real parts.",
      'Python with gpiozero runs on a virtual Raspberry Pi 4 or Zero, right in the browser.',
      'Drag parts, wire pin to pin or on a breadboard, set any resistor value, and get warned about wiring mistakes such as an LED without a resistor or a short.',
      'Press buttons, turn knobs and move sensor sliders while it runs; a multimeter, serial monitor and live graph help find out why a circuit misbehaves.',
      '60+ parts: LEDs and colour strips, displays, motors and drivers, sensors, keypads, a microSD card and more.',
    ],
    stack: ['TypeScript', 'React', 'Vite', 'CodeMirror', 'avr8js', 'rp2040js', 'Pyodide', 'Vitest', 'Playwright'],
    chest: 'wood',
    repo: 'https://github.com/Fikkkkkkkkkk/ProtoPad',
  },
  {
    id: 'dailypan',
    title: 'DailyPan',
    period: 'Dec 2026',
    summary: 'A recipe site for people just learning to cook: 100+ dishes from around the world with plain steps, per-step amounts and built-in timers.',
    details: [
      'Start with what you have: pick your ingredients and see the dishes you are closest to making.',
      'Cook Mode shows one large step at a time with several timers running; tap words like "simmer" to see what they mean.',
      'Filter by time, equipment and cuisine, leave out allergens, and see a halal guide and rough cost for each dish.',
      'Scale servings in metric or US units, and build one shopping list from several recipes, sorted by aisle.',
      'No account: saved recipes, notes and lists stay in your browser, with a backup to move devices.',
    ],
    stack: ['Astro', 'TypeScript', 'Tailwind CSS'],
    chest: 'wood',
    repo: 'https://github.com/Fikkkkkkkkkk/DailyPan',
  },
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
    chest: 'wood',
    repo: 'https://github.com/Fikkkkkkkkkk/pagekit-pdf-toolkit',
  },
  {
    id: 'typopulse',
    title: 'TypoPulse',
    period: 'Jul – Dec 2026 · Completed',
    summary: 'A typing test that finds the letters slowing you down, and builds practice around them.',
    details: [
      'Tracks every letter you type, works out which ones you miss or hesitate on, and picks practice words that use them.',
      'Daily goal, streak, and a speed and accuracy chart for each letter, so you can see a weak key improve.',
      'Results plotted second by second (speed, raw speed, accuracy, consistency), with replays, word history and personal bests.',
      'Scores are checked on the server; hashed passwords, CSRF tokens, login limits and one-time reset links protect accounts.',
      'Ten themes, 21 fonts and a command menu; works on phones and without an account. Tested with pytest and Node.',
    ],
    stack: ['Python', 'Flask', 'SQLAlchemy', 'Flask-Login', 'SQLite', 'JavaScript', 'Tailwind CSS', 'Chart.js', 'pytest'],
    chest: 'wood',
    repo: 'https://github.com/Fikkkkkkkkkk/TypoPulse',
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
