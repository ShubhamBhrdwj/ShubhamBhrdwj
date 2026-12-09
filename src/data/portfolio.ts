export interface GalleryAsset {
  id: string;
  label: string;
  index: string;
  src: string;
  alt: string;
}

export interface LinkItem {
  label: string;
  url: string;
}

export interface StackRow {
  category: string;
  items: string;
}

export interface ContactLink {
  label: string;
  handle: string;
  url: string;
}

export interface AdditionalProjectView {
  id: string;
  label: string;
  src: string;
  alt: string;
  caption: string;
}

export interface AdditionalProject {
  id: string;
  index: string;
  title: string;
  organization: string;
  role: string;
  category: string;
  summary: string;
  capabilities: string;
  repoUrl?: string;
  liveUrl?: string;
  views: AdditionalProjectView[];
  mobileView?: AdditionalProjectView;
  accentTint: {
    bgRgb: [number, number, number];
    accentRgb: [number, number, number];
  };
}

export const IDENTITY = {
  name: 'Shubham Bhardwaj',
  studio: 'Taveon LABS',
  studioLogo: '/assets/taveon/taveon-white.png',
  eyebrow: 'Software Developer',
  location: 'Gurugram, IN',
  heroStatement:
    'Software developer building apps under Taveon LABS | shipping Digii+ on Google Play alongside community web projects.',
  contactInvite:
    'Open to software engineering roles, mobile builds, and collaborative web projects.',
  email: 'shubhamshout2007@gmail.com',
  copyright: '© 2026 Shubham Bhardwaj · Gurugram, IN',
  links: {
    github: 'https://github.com/ShubhamBhrdwj',
    linkedin: 'https://www.linkedin.com/in/mr-shubham-bhardwaj/',
    taveonPlayStore: 'https://play.google.com/store/apps/dev?id=9213099417930882726',
    taveonLinkedin: 'https://www.linkedin.com/company/taveon-labs',
  },
} as const;

export const TAVEON_DIGII = {
  studioName: 'Taveon LABS',
  studioLogo: '/assets/taveon/taveon-white.png',
  studioAccentLead: 'Personal software studio',
  studioStatementRest: 'where Digii+ is built and published',
  studioLinks: [
    {
      label: 'Taveon LABS Play Store ↗',
      url: IDENTITY.links.taveonPlayStore,
    },
    {
      label: 'Taveon LABS LinkedIn ↗',
      url: IDENTITY.links.taveonLinkedin,
    },
  ] satisfies LinkItem[],
  product: {
    label: 'Flagship Release · Google Play',
    title: 'Digii+',
    logo: '/assets/digii/logo/digibl.png',
    summary:
      'Production mobile application published on Google Play under Taveon LABS. Built around academic attendance tracking, marks analytics, semester projection workflows, and end-to-end QA verification.',
    capabilities: 'Android · Play Console · QA Verification',
    primaryLink: {
      label: 'View on Google Play ↗',
      url: 'https://play.google.com/store/apps/details?id=com.maitri.mobile',
    } satisfies LinkItem,
    screens: [
      {
        id: 'home',
        index: '01',
        label: 'Home',
        src: '/assets/digii/screens/1.jpg',
        alt: 'Digii+ Home screen showing attendance summary and daily class schedule',
      },
      {
        id: 'attendance',
        index: '02',
        label: 'Attendance',
        src: '/assets/digii/screens/3.jpg',
        alt: 'Digii+ Attendance screen listing course-wise percentages',
      },
      {
        id: 'marks',
        index: '03',
        label: 'Marks',
        src: '/assets/digii/screens/2.jpg',
        alt: 'Digii+ Marks screen showing assessment records',
      },
      {
        id: 'projection',
        index: '04',
        label: 'Projection',
        src: '/assets/digii/screens/4.jpg',
        alt: 'Digii+ Attendance Projection simulator',
      },
      {
        id: 'timeline',
        index: '05',
        label: 'Timeline',
        src: '/assets/digii/screens/5.jpg',
        alt: 'Digii+ Lecture Timeline view',
      },
    ] satisfies GalleryAsset[],
  },
} as const;

export const ADDITIONAL_WORK_SECTION = {
  eyebrow: 'Community & External Engineering',
  title: 'Additional Work',
  subtitle:
    'Selected community, volunteer, and external engineering projects alongside Taveon LABS.',
} as const;

export const additionalWork: readonly AdditionalProject[] = [
  {
    id: 'robothon-3-0',
    index: '01',
    title: 'Robothon 3.0',
    organization: 'Robotics Club',
    role: 'Volunteer Web Developer',
    category: 'Event Web Platform',
    summary:
      'Engineered the event web platform for the Robotics Club flagship Robothon 3.0 competition, focused on responsive front-end architecture and production deployment.',
    capabilities: 'Responsive Front-End · Clean Architecture · Deployment',
    repoUrl: 'https://github.com/lukan-lawslaf/Robothon-3.O-',
    views: [
      {
        id: 'splash',
        label: 'Splash',
        src: '/assets/robothon/robothon-hero-desktop.png',
        alt: 'Robothon 3.0 desktop splash screen for Robotics Club',
        caption: 'Robothon 3.0 — Desktop Splash (1440×900)',
      },
      {
        id: 'portal',
        label: 'Portal',
        src: '/assets/robothon/robothon-showcase-desktop.png',
        alt: 'Robothon 3.0 desktop participant portal view',
        caption: 'Robothon 3.0 — Desktop Portal (1440×900)',
      },
    ],
    mobileView: {
      id: 'mobile',
      label: 'Mobile · 390×844',
      src: '/assets/robothon/robothon-mobile.png',
      alt: 'Robothon 3.0 mobile responsive portal view',
      caption: 'Robothon 3.0 — Mobile (390×844)',
    },
    accentTint: {
      bgRgb: [12, 6, 4],
      accentRgb: [234, 88, 12],
    },
  },
];

export const STACK_LEDGER: readonly StackRow[] = [
  {
    category: 'Languages',
    items: 'C, Java, Python, JavaScript, React, TypeScript',
  },
  {
    category: 'Mobile & Web',
    items: 'Android & Play Console, HTML / Tailwind CSS, Responsive Architecture',
  },
  {
    category: 'Systems & QA',
    items: 'Git & GitHub, QA Verification, AI Automation Tooling and Assisted Development',
  },
] as const;

export const CONTACT_LINKS: readonly ContactLink[] = [
  {
    label: 'GitHub',
    handle: 'github.com/ShubhamBhrdwj',
    url: IDENTITY.links.github,
  },
  {
    label: 'LinkedIn',
    handle: 'linkedin.com/in/mr-shubham-bhardwaj',
    url: IDENTITY.links.linkedin,
  },
  {
    label: 'Taveon LABS — Play Store',
    handle: 'Google Play Developer Console',
    url: IDENTITY.links.taveonPlayStore,
  },
  {
    label: 'Taveon LABS — LinkedIn',
    handle: 'linkedin.com/company/taveon-labs',
    url: IDENTITY.links.taveonLinkedin,
  },
] as const;
