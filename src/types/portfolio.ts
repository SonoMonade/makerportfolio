export type ColorScheme = 'white' | 'paper' | 'gallery' | 'dark';
export type FontFamilyPreset = 'sans' | 'serif' | 'mono';
export type GridLayoutPreset = 'cols-4' | 'cols-3' | 'cols-2' | 'list';
export type HomeLayoutPreset = 'wireframe' | 'left' | 'center' | 'split' | 'blocks-only';
export type MaxWidthPreset = '880px' | '1040px' | '1280px';
export type AspectPreset = 'auto' | '16/9' | '4/3' | '1/1' | '3/4';

export type MenuItemType = 'home' | 'info' | 'page' | 'project' | 'tag' | 'url' | 'next';
export type PublishStatus = 'published' | 'draft';
export type AlignOption = 'left' | 'center' | 'right';
export type HorizontalSide = 'left' | 'right';
export type ImageFitOption = 'cover' | 'contain';
export type DividerStyle = 'none' | 'solid' | 'dashed' | 'dotted' | 'double' | 'short' | 'symbol';
export type ButtonVariant = 'accent' | 'solid' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ViewportMode = 'desktop' | 'tablet' | 'mobile';
export type CmsTab = 'pages' | 'menu' | 'bio' | 'style' | 'export';
export type AppView = 'home' | 'info' | 'project' | 'page';
export type BlockOwnerKind = 'home' | 'page' | 'project';
export type DriveSyncStatus =
  | 'disconnected'
  | 'needs-permission'
  | 'syncing'
  | 'synced'
  | 'unsupported'
  | 'error';

export interface ThemeSettings {
  colorScheme: ColorScheme;
  accentColor: string;
  customBgColor?: string;
  customTextColor?: string;
  fontFamily: FontFamilyPreset;
  gridLayout: GridLayoutPreset;
  homeLayout: HomeLayoutPreset;
  maxWidth: MaxWidthPreset;
  thumbAspect?: AspectPreset;
  /** Vertical gap between sections/blocks in px */
  sectionGap?: number;
  /** Default gap between columns in multi-column grids in px */
  columnGap?: number;
  /** Space below sticky header in px */
  headerGap?: number;
  /** Space between stage content and footer in px */
  pageBottomGap?: number;
  /** Vertical padding inside sticky header in px */
  headerPadding?: number;
}

export interface MenuItem {
  id: string;
  label: string;
  type: MenuItemType;
  target: string;
  visible: boolean;
  newTab: boolean;
}

export interface ActionButtonItem {
  id: string;
  label: string;
  url: string;
  variant: ButtonVariant;
  size?: ButtonSize;
  symbol?: string;
  newTab?: boolean;
}

export interface HomeData {
  eyebrow: string;
  headline: string;
  intro: string;
  ctaText: string;
  ctaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  heroImageUrl: string;
  heroAspect?: AspectPreset;
  heroWidth?: string;
  heroMaxHeight?: string;
  heroFit?: ImageFitOption;
  heroCaption?: string;
  heroSide?: HorizontalSide;
  heroGap?: number;
  extraButtons?: ActionButtonItem[];
  blocks?: ContentBlock[];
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
  portraitAspect?: AspectPreset;
  portraitWidth?: string;
  portraitMaxHeight?: string;
  portraitCaption?: string;
  portraitSide?: HorizontalSide;
  intro: string;
  methodTitle?: string;
  contactsTitle?: string;
  paragraphs: string[];
  cvSections: CvSection[];
  contacts: ContactItem[];
}

export interface BlockSpacingFields {
  marginTop?: number;
  marginBottom?: number;
}

export interface SingleBlock extends BlockSpacingFields {
  type: 'single';
  width: string;
  align: AlignOption;
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  caption: string;
  imageUrl: string;
  svg?: string;
}

export interface PairColumnItem {
  caption: string;
  imageUrl: string;
  width?: string;
  align?: AlignOption;
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  svg?: string;
}

export interface PairBlock extends BlockSpacingFields {
  type: 'pair';
  ratio: string;
  gap?: string;
  items: PairColumnItem[];
}

export interface GridColumnItem {
  kind: 'image' | 'text';
  caption?: string;
  imageUrl?: string;
  width?: string;
  align?: AlignOption;
  aspect?: AspectPreset;
  maxHeight?: string;
  imgFit?: ImageFitOption;
  svg?: string;
  heading?: string;
  text?: string;
}

export interface GridBlock extends BlockSpacingFields {
  type: 'grid';
  cols: string;
  gap: string;
  items: GridColumnItem[];
}

export interface TextBlock extends BlockSpacingFields {
  type: 'text';
  width: string;
  align: AlignOption;
  heading: string;
  text: string;
  accentHeading?: boolean;
}

export interface VideoBlock extends BlockSpacingFields {
  type: 'video';
  width: string;
  align: AlignOption;
  videoUrl: string;
  caption: string;
}

export interface SpacerBlock extends BlockSpacingFields {
  type: 'spacer';
  height: number;
  showLine: boolean;
  lineStyle?: DividerStyle;
  symbol?: string;
  label?: string;
  align?: AlignOption;
  useAccentColor?: boolean;
}

export interface ButtonsBlock extends BlockSpacingFields {
  type: 'buttons';
  align: AlignOption;
  items: ActionButtonItem[];
}

export interface CalloutBlock extends BlockSpacingFields {
  type: 'callout';
  width?: string;
  align?: AlignOption;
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
  | ButtonsBlock
  | CalloutBlock;

export type NewBlockPreset =
  | 'single'
  | 'pair'
  | 'grid3'
  | 'grid4'
  | 'textImage'
  | 'text'
  | 'buttons'
  | 'video'
  | 'spacer'
  | 'symbol'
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
  indexTitle?: string;
  indexEmptyText?: string;
  footerCopy: string;
  footerNote: string;
  footerImageUrl: string;
  footerImageAspect?: AspectPreset;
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

export const ACCENT_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: 'Inchiostro', hex: '#111111' },
  { label: 'Cobalto', hex: '#2563eb' },
  { label: 'Cinabro', hex: '#dc2626' },
  { label: 'Terracotta', hex: '#c2410c' },
  { label: 'Ocra', hex: '#b45309' },
  { label: 'Bosco', hex: '#15803d' },
  { label: 'Petrolio', hex: '#0f766e' },
  { label: 'Prugna', hex: '#6d28d9' },
];

export const EDITORIAL_SYMBOLS: string[] = [
  '✦',
  '✳',
  '◆',
  '◇',
  '○',
  '●',
  '§',
  '❖',
  '※',
  '• • •',
  '★',
  '∞',
  '→',
  '↗',
  '↓',
  '×',
  '—',
];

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
  indexTitle: 'Progetti',
  indexEmptyText: 'Nessun progetto pubblicato ancora.',
  footerCopy: '© Gloria Angelini — Visual & Graphic Design',
  footerNote: 'Roma, Italia — Info@sonomonade.org',
  footerImageUrl: DEFAULT_FOOTER_IMAGE,
  footerImageAspect: 'auto',
  theme: {
    colorScheme: 'white',
    accentColor: '#111111',
    customBgColor: '',
    customTextColor: '',
    fontFamily: 'sans',
    gridLayout: 'cols-4',
    homeLayout: 'wireframe',
    maxWidth: '1040px',
    thumbAspect: 'auto',
    sectionGap: 24,
    columnGap: 16,
    headerGap: 28,
    pageBottomGap: 40,
    headerPadding: 14,
  },
  menu: [
    { id: 'm-home', label: 'Home', type: 'home', target: '', visible: true, newTab: false },
    { id: 'm-info', label: 'Chi sono', type: 'info', target: '', visible: true, newTab: false },
  ],
  home: {
    eyebrow: 'Visual & Graphic Design — Roma',
    headline:
      'Progettazione visiva, grafica di pubblica utilità, editoria e ricerca fotografica.',
    intro:
      'Spazio editoriale dedicato a sistemi di comunicazione chiari, identità visive culturali e pubblicazioni indipendenti.',
    ctaText: '',
    ctaUrl: '',
    secondaryCtaText: 'Chi sono & CV',
    secondaryCtaUrl: '#info',
    heroImageUrl: DEFAULT_HERO_IMAGE,
    heroAspect: 'auto',
    heroWidth: '100%',
    heroMaxHeight: '',
    heroFit: 'cover',
    heroCaption: '',
    heroSide: 'left',
    heroGap: 32,
    extraButtons: [],
    blocks: [],
  },
  bio: {
    title: 'Chi sono & Approccio Progettuale',
    subtitle: 'Visual & Graphic Designer — Roma',
    showPortrait: true,
    portraitUrl: DEFAULT_BIO_IMAGE,
    portraitAspect: 'auto',
    portraitWidth: '240px',
    portraitMaxHeight: '',
    portraitCaption: '',
    portraitSide: 'right',
    intro:
      'Sono una progettista grafica con sede a Roma. Il mio lavoro si concentra sulla grafica di pubblica utilità, il design editoriale, l’identità visiva per istituzioni culturali e la ricerca fotografica contemporanea.',
    methodTitle: 'Metodo & Pratica',
    contactsTitle: 'Contatti & Riferimenti',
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
