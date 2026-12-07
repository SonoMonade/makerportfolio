export type ColorScheme = 'white' | 'paper' | 'gallery' | 'dark';
export type FontFamilyPreset = 'sans' | 'serif' | 'mono';
export type GridLayoutPreset = 'cols-4' | 'cols-3' | 'cols-2' | 'list';
export type HomeLayoutPreset = 'wireframe' | 'left' | 'center' | 'split';
export type MaxWidthPreset = '880px' | '1040px' | '1280px';

export type MenuItemType = 'home' | 'info' | 'page' | 'project' | 'tag' | 'url' | 'next';
export type PublishStatus = 'published' | 'draft';
export type AlignOption = 'left' | 'center' | 'right';
export type ImageFitOption = 'cover' | 'contain';
export type ViewportMode = 'desktop' | 'tablet' | 'mobile';
export type CmsTab = 'projects' | 'pages' | 'menu' | 'bio' | 'style' | 'export';
export type AppView = 'home' | 'info' | 'project' | 'page';
export type DriveSyncStatus =
  | 'disconnected'
  | 'needs-permission'
  | 'syncing'
  | 'synced'
  | 'unsupported'
  | 'error';

export interface ThemeSettings {
  colorScheme: ColorScheme;
  fontFamily: FontFamilyPreset;
  gridLayout: GridLayoutPreset;
  homeLayout: HomeLayoutPreset;
  maxWidth: MaxWidthPreset;
}

export interface MenuItem {
  id: string;
  label: string;
  type: MenuItemType;
  target: string;
  visible: boolean;
  newTab: boolean;
}

export interface HomeData {
  eyebrow: string;
  headline: string;
  intro: string;
  ctaText: string;
  heroImageUrl: string;
}

export interface CvItem {
  period: string;
  role: string;
  org: string;
}

export interface CvSection {
  title: string;
  items: CvItem[];
}

export interface ContactItem {
  label: string;
  value: string;
  href: string;
}

export interface BioData {
  title: string;
  subtitle: string;
  showPortrait: boolean;
  portraitUrl: string;
  intro: string;
  paragraphs: string[];
  cvSections: CvSection[];
  contacts: ContactItem[];
}

export interface SingleBlock {
  type: 'single';
  width: string;
  align: AlignOption;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  caption: string;
  imageUrl: string;
  svg?: string;
}

export interface PairColumnItem {
  caption: string;
  imageUrl: string;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  svg?: string;
}

export interface PairBlock {
  type: 'pair';
  ratio: string;
  items: PairColumnItem[];
}

export interface GridColumnItem {
  kind: 'image' | 'text';
  caption?: string;
  imageUrl?: string;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  svg?: string;
  heading?: string;
  text?: string;
}

export interface GridBlock {
  type: 'grid';
  cols: string;
  gap: string;
  items: GridColumnItem[];
}

export interface TextBlock {
  type: 'text';
  width: string;
  align: AlignOption;
  heading: string;
  text: string;
}

export interface VideoBlock {
  type: 'video';
  width: string;
  align: AlignOption;
  videoUrl: string;
  caption: string;
}

export interface SpacerBlock {
  type: 'spacer';
  height: number;
  showLine: boolean;
}

export interface CalloutBlock {
  type: 'callout';
  title: string;
  subtitle: string;
  linkText: string;
  linkUrl: string;
}

export type ContentBlock =
  | SingleBlock
  | PairBlock
  | GridBlock
  | TextBlock
  | VideoBlock
  | SpacerBlock
  | CalloutBlock;

export type NewBlockPreset =
  | 'single'
  | 'pair'
  | 'grid3'
  | 'grid4'
  | 'textImage'
  | 'text'
  | 'video'
  | 'spacer'
  | 'callout';

export interface ProjectItem {
  id: string;
  title: string;
  status: PublishStatus;
  meta: string;
  tags: string[];
  thumbUrl: string;
  thumbSvg?: string;
  description: string;
  blocks: ContentBlock[];
}

export interface CustomPage {
  id: string;
  title: string;
  status: PublishStatus;
  meta: string;
  description: string;
  blocks: ContentBlock[];
}

export interface PortfolioData {
  siteTitle: string;
  siteSubtitle: string;
  siteDescription: string;
  footerCopy: string;
  footerNote: string;
  footerImageUrl: string;
  theme: ThemeSettings;
  menu: MenuItem[];
  home: HomeData;
  bio: BioData;
  customPages: CustomPage[];
  projects: ProjectItem[];
}

export interface ThemePalette {
  label: string;
  bg: string;
  surface: string;
  text: string;
  secondary: string;
  border: string;
}

export const THEME_PRESETS: Record<ColorScheme, ThemePalette> = {
  white: {
    label: 'Bianco Puro',
    bg: '#ffffff',
    surface: '#f6f6f5',
    text: '#111111',
    secondary: '#626262',
    border: '#e5e5e3',
  },
  paper: {
    label: 'Carta Calda',
    bg: '#f9f8f5',
    surface: '#f1efe9',
    text: '#1a1917',
    secondary: '#66625a',
    border: '#e2dfd7',
  },
  gallery: {
    label: 'Grigio Galleria',
    bg: '#f2f3f5',
    surface: '#e7e9ed',
    text: '#111315',
    secondary: '#595f67',
    border: '#d6dae0',
  },
  dark: {
    label: 'Dark Mode',
    bg: '#0c0c0d',
    surface: '#161618',
    text: '#f3f3f2',
    secondary: '#9c9ca1',
    border: '#27272a',
  },
};

export const FONT_PRESETS: Record<FontFamilyPreset, { label: string; body: string; display: string }> = {
  sans: {
    label: 'Minimal Sans (Plus Jakarta / DM Sans)',
    body: '"DM Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
    display: '"Plus Jakarta Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
  },
  serif: {
    label: 'Editoriale Serif (Cormorant / DM Sans)',
    body: '"DM Sans", Georgia, serif',
    display: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  },
  mono: {
    label: 'Tecnico Monospace (IBM Plex Mono)',
    body: '"IBM Plex Mono", "SFMono-Regular", Menlo, monospace',
    display: '"IBM Plex Mono", "SFMono-Regular", Menlo, monospace',
  },
};

export const DEFAULT_HERO_IMAGE = './src/assets/images/hero_editorial_spread_1796640880532.jpg';
export const DEFAULT_BIO_IMAGE = './src/assets/images/bio_studio_still_life_1796640881507.jpg';
export const DEFAULT_FOOTER_IMAGE = './src/assets/images/footer_colophon_print_1796640881272.jpg';

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  siteTitle: 'Gloria Angelini',
  siteSubtitle: 'Visual & Graphic Design',
  siteDescription:
    'Portfolio di Graphic Design, Grafica di Pubblica Utilità, Fotografia e Pubblicazioni.',
  footerCopy: '© Gloria Angelini — Visual & Graphic Design',
  footerNote: 'Roma, Italia — Info@sonomonade.org',
  footerImageUrl: DEFAULT_FOOTER_IMAGE,
  theme: {
    colorScheme: 'white',
    fontFamily: 'sans',
    gridLayout: 'cols-4',
    homeLayout: 'wireframe',
    maxWidth: '1040px',
  },
  menu: [
    { id: 'm-home', label: 'Home', type: 'home', target: '', visible: true, newTab: false },
    { id: 'm-info', label: 'Chi sono', type: 'info', target: '', visible: true, newTab: false },
    { id: 'm-next', label: 'next →', type: 'next', target: '', visible: true, newTab: false },
  ],
  home: {
    eyebrow: 'Visual & Graphic Design — Roma',
    headline:
      'Progettazione visiva, grafica di pubblica utilità, editoria e ricerca fotografica.',
    intro:
      'Spazio editoriale dedicato a sistemi di comunicazione chiari, identità visive culturali e pubblicazioni indipendenti. Apri il gestionale per personalizzare testi, menu e aggiungere i tuoi progetti.',
    ctaText: 'Esplora i progetti →',
    heroImageUrl: DEFAULT_HERO_IMAGE,
  },
  bio: {
    title: 'Chi sono & Approccio Progettuale',
    subtitle: 'Visual & Graphic Designer — Roma',
    showPortrait: true,
    portraitUrl: DEFAULT_BIO_IMAGE,
    intro:
      'Sono una progettista grafica con sede a Roma. Il mio lavoro si concentra sulla grafica di pubblica utilità, il design editoriale, l’identità visiva per istituzioni culturali e la ricerca fotografica contemporanea.',
    paragraphs: [
      'Credo in una progettazione chiara, responsabile ed essenziale, in cui la tipografia e la griglia diventano strumenti di comprensione e accessibilità per il pubblico.',
      'Collaboro con enti pubblici, associazioni civiche, case editrici e studi di architettura curando ogni fase del progetto: dal concept visivo alla produzione esecutiva.',
    ],
    cvSections: [
      {
        title: 'Esperienze Professionali & Formazione',
        items: [
          {
            period: '2023 — Oggi',
            role: 'Visual & Graphic Designer Indipendente',
            org: 'Comunicazione di pubblica utilità, editoria e identità culturali — Roma',
          },
        ],
      },
    ],
    contacts: [
      { label: 'Email', value: 'Info@sonomonade.org', href: 'mailto:Info@sonomonade.org' },
      { label: 'Sede', value: 'Roma / Italia', href: '' },
      { label: 'Instagram', value: '@sonomonade', href: 'https://instagram.com' },
    ],
  },
  customPages: [],
  projects: [],
};
