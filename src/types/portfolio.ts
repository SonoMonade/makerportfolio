export type ColorScheme = 'white' | 'paper' | 'gallery' | 'dark';
export type FontFamilyPreset = 'sans' | 'serif' | 'mono';
export type GridLayoutPreset = 'cols-4' | 'cols-3' | 'cols-2' | 'list';
export type HomeLayoutPreset = 'wireframe' | 'left' | 'center' | 'split' | 'blocks-only';
export type MaxWidthPreset = string;
export type AspectPreset = 'auto' | '16/9' | '4/3' | '1/1' | '3/4';

export type MenuItemType = 'home' | 'info' | 'page' | 'project' | 'tag' | 'url' | 'next';
export type PublishStatus = 'published' | 'draft';
export type AlignOption = 'left' | 'center' | 'right';
export type ExtendedAlignOption = 'left' | 'center' | 'right' | 'justify';
export type HorizontalSide = 'left' | 'right';
export type ImageFitOption = 'cover' | 'contain';
export type DividerStyle = 'none' | 'solid' | 'dashed' | 'dotted' | 'double' | 'short' | 'symbol';
export type ButtonVariant = 'accent' | 'solid' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ViewportMode = 'desktop' | 'tablet' | 'mobile';
export type CmsTab = 'pages' | 'menu' | 'bio' | 'style' | 'export';
export type AppView = 'home' | 'info' | 'project' | 'page';
export type BlockOwnerKind = 'home' | 'page' | 'project';
export type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
export type TextTransformOption = 'none' | 'uppercase' | 'lowercase' | 'capitalize';
export type FontWeightOption = '300' | '400' | '500' | '600' | '700';
export type BorderStyleOption = 'none' | 'solid' | 'dashed' | 'dotted';
export type ShadowPreset = 'none' | 'sm' | 'md' | 'lg';
export type BackgroundType = 'none' | 'color' | 'gradient' | 'image' | 'video';
export type MotionPreset =
  | 'none'
  | 'fade-in'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in';
export type FlexDirectionOption = 'row' | 'column';
export type JustifyContentOption =
  | 'flex-start'
  | 'center'
  | 'flex-end'
  | 'space-between'
  | 'space-around';
export type AlignItemsOption = 'flex-start' | 'center' | 'flex-end' | 'stretch';
export type DriveSyncStatus =
  | 'disconnected'
  | 'needs-permission'
  | 'syncing'
  | 'synced'
  | 'unsupported'
  | 'error';

export interface FontOption {
  id: string;
  label: string;
  css: string;
  category: 'sans' | 'serif' | 'mono';
}

export const FONT_FAMILIES: FontOption[] = [
  {
    id: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    css: '"Plus Jakarta Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
    category: 'sans',
  },
  {
    id: 'DM Sans',
    label: 'DM Sans',
    css: '"DM Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
    category: 'sans',
  },
  {
    id: 'Manrope',
    label: 'Manrope',
    css: '"Manrope", "Helvetica Neue", Helvetica, Arial, sans-serif',
    category: 'sans',
  },
  {
    id: 'Outfit',
    label: 'Outfit',
    css: '"Outfit", "Helvetica Neue", Helvetica, Arial, sans-serif',
    category: 'sans',
  },
  {
    id: 'Archivo',
    label: 'Archivo',
    css: '"Archivo", "Helvetica Neue", Helvetica, Arial, sans-serif',
    category: 'sans',
  },
  {
    id: 'Cormorant Garamond',
    label: 'Cormorant Garamond (Serif)',
    css: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
    category: 'serif',
  },
  {
    id: 'Playfair Display',
    label: 'Playfair Display (Serif)',
    css: '"Playfair Display", Georgia, serif',
    category: 'serif',
  },
  {
    id: 'Lora',
    label: 'Lora (Serif)',
    css: '"Lora", Georgia, serif',
    category: 'serif',
  },
  {
    id: 'Fraunces',
    label: 'Fraunces (Serif)',
    css: '"Fraunces", Georgia, serif',
    category: 'serif',
  },
  {
    id: 'IBM Plex Mono',
    label: 'IBM Plex Mono (Monospace)',
    css: '"IBM Plex Mono", "SFMono-Regular", Menlo, monospace',
    category: 'mono',
  },
];

export interface ThemeSettings {
  colorScheme: ColorScheme;
  accentColor: string;
  customBgColor?: string;
  customTextColor?: string;
  fontFamily: FontFamilyPreset;
  /** Explicit display (headings) font family name */
  displayFont?: string;
  /** Explicit body font family name */
  bodyFont?: string;
  /** Global body font size in px */
  bodyFontSize?: number;
  /** Global body line-height */
  bodyLineHeight?: number;
  /** Global body font weight */
  bodyFontWeight?: FontWeightOption;
  /** Global headings font weight */
  headingWeight?: FontWeightOption;
  /** Global headings scale multiplier (0.8 - 1.5) */
  headingScale?: number;
  /** Global headings text transform */
  headingTransform?: TextTransformOption;
  /** Global headings letter spacing in em */
  headingLetterSpacing?: number;
  gridLayout: GridLayoutPreset;
  homeLayout: HomeLayoutPreset;
  /** Content box width (e.g. '1040px', '1280px', '100%') */
  maxWidth: MaxWidthPreset;
  /** Horizontal page margin (left/right padding in px) */
  pagePaddingX?: number;
  /** Top/bottom breathing padding of the page canvas in px */
  pagePaddingY?: number;
  /** Optional inner box background for content container */
  contentBoxBg?: string;
  /** Optional inner box padding in px */
  contentBoxPadding?: number;
  /** Optional inner box border radius in px */
  contentBoxRadius?: number;
  /** Optional inner box hairline border */
  contentBoxBorder?: boolean;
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

export interface FourSideSpacing {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  linked?: boolean;
}

export interface BlockTypographySettings {
  fontFamily?: string;
  fontSize?: number;
  fontSizeUnit?: 'px' | 'rem';
  fontWeight?: FontWeightOption;
  textTransform?: TextTransformOption;
  lineHeight?: number;
  letterSpacing?: number;
}

export interface BlockBackgroundSettings {
  type?: BackgroundType;
  color?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  imageUrl?: string;
  videoUrl?: string;
  overlayOpacity?: number;
}

export interface BlockBorderSettings {
  style?: BorderStyleOption;
  width?: number;
  color?: string;
  radius?: number;
  shadow?: ShadowPreset;
}

export interface BlockStyleSettings {
  textColor?: string;
  headingColor?: string;
  typography?: BlockTypographySettings;
  background?: BlockBackgroundSettings;
  border?: BlockBorderSettings;
}

export interface BlockAdvancedSettings {
  margin?: FourSideSpacing;
  padding?: FourSideSpacing;
  motion?: MotionPreset;
  hideDesktop?: boolean;
  hideTablet?: boolean;
  hideMobile?: boolean;
}

export interface ContainerLayoutSettings {
  direction?: FlexDirectionOption;
  justifyContent?: JustifyContentOption;
  alignItems?: AlignItemsOption;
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
  customBg?: string;
  customColor?: string;
  borderRadius?: number;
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
  style?: BlockStyleSettings;
  advanced?: BlockAdvancedSettings;
  layout?: ContainerLayoutSettings;
}

export interface HeadingBlock extends BlockSpacingFields {
  type: 'heading';
  tag: HeadingTag;
  text: string;
  align: ExtendedAlignOption;
  width?: string;
  linkUrl?: string;
  useAccentColor?: boolean;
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
  /** Optional link buttons inside a text column */
  buttons?: ActionButtonItem[];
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
  align: ExtendedAlignOption;
  heading: string;
  text: string;
  /** Optional rich formatted HTML (sanitized strictly to b/i/u/ul/ol/li/a/p/br/blockquote) */
  richHtml?: string;
  accentHeading?: boolean;
  /** Optional link buttons directly inside the paragraph */
  buttons?: ActionButtonItem[];
}

export interface VideoBlock extends BlockSpacingFields {
  type: 'video';
  width: string;
  align: AlignOption;
  videoUrl: string;
  caption: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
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
  align: ExtendedAlignOption;
  items: ActionButtonItem[];
}

export interface GalleryImageItem {
  id: string;
  imageUrl: string;
  caption: string;
  svg?: string;
}

export interface GalleryBlock extends BlockSpacingFields {
  type: 'gallery';
  displayMode: 'grid' | 'carousel';
  columns: number;
  slidesPerView?: number;
  gap: number;
  aspect: AspectPreset;
  imgFit: ImageFitOption;
  items: GalleryImageItem[];
}

export interface AccordionItem {
  id: string;
  title: string;
  content: string;
}

export interface AccordionBlock extends BlockSpacingFields {
  type: 'accordion';
  width?: string;
  align?: AlignOption;
  allowMultiple?: boolean;
  firstOpen?: boolean;
  items: AccordionItem[];
}

export interface TabItem {
  id: string;
  label: string;
  title?: string;
  content: string;
}

export interface TabsBlock extends BlockSpacingFields {
  type: 'tabs';
  width?: string;
  align?: AlignOption;
  orientation?: 'horizontal' | 'vertical';
  items: TabItem[];
}

export interface MapBlock extends BlockSpacingFields {
  type: 'map';
  address: string;
  lat: number;
  lng: number;
  zoom: number;
  height: number;
  width?: string;
  align?: AlignOption;
  caption?: string;
  customEmbedUrl?: string;
}

export interface FormBlock extends BlockSpacingFields {
  type: 'form';
  preset: 'contact' | 'newsletter';
  title: string;
  subtitle?: string;
  recipientEmail: string;
  endpointUrl?: string;
  showName: boolean;
  showSubject: boolean;
  showMessage: boolean;
  showPrivacy: boolean;
  submitLabel: string;
  successMessage: string;
  width?: string;
  align?: AlignOption;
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

export interface ContainerColumn {
  id: string;
  /** Optional card/box surface styling (bg, border, radius, shadow) */
  bgColor?: string;
  useSurfaceBg?: boolean;
  bordered?: boolean;
  borderColor?: string;
  borderRadius?: number;
  padding?: number;
  gap?: number;
  verticalAlign?: 'flex-start' | 'center' | 'flex-end' | 'space-between';
  style?: BlockStyleSettings;
  blocks: ContentBlock[];
}

export interface ContainerBlock extends BlockSpacingFields {
  type: 'container';
  /** Column template: '1fr', '1fr 1fr', '2fr 1fr', '1fr 2fr', '1fr 1fr 1fr', '1fr 1fr 1fr 1fr' */
  cols: string;
  /** Gap between boxes in px */
  gap: number;
  width?: string;
  align?: AlignOption;
  equalHeight?: boolean;
  columns: ContainerColumn[];
}

export type CodeLanguageOption =
  | 'apps-script'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'html'
  | 'css'
  | 'json'
  | 'sql'
  | 'prompt'
  | 'text';

export const CODE_LANGUAGE_OPTIONS: Array<{ id: CodeLanguageOption; label: string }> = [
  { id: 'apps-script', label: 'Google Apps Script' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'json', label: 'JSON' },
  { id: 'sql', label: 'SQL' },
  { id: 'prompt', label: 'Prompt AI' },
  { id: 'text', label: 'Testo semplice' },
];

export interface CodeBlock extends BlockSpacingFields {
  type: 'code';
  title?: string;
  language?: CodeLanguageOption;
  code: string;
  theme?: 'dark' | 'light';
  showLineNumbers?: boolean;
  showCopyButton?: boolean;
  maxHeight?: number;
  caption?: string;
  width?: string;
  align?: AlignOption;
}

export interface CaseStudyMetaRow {
  id: string;
  label: string;
  value: string;
}

export interface CaseStudyItem {
  id: string;
  eyebrow?: string;
  title: string;
  summary: string;
  ctaLabel?: string;
  imageUrl?: string;
  imageCaption?: string;
  metadata: CaseStudyMetaRow[];
  body: string;
  richHtml?: string;
  code?: string;
  codeTitle?: string;
  codeLanguage?: CodeLanguageOption;
  buttons?: ActionButtonItem[];
}

export interface CaseStudyBlock extends BlockSpacingFields {
  type: 'caseStudy';
  /** 'accordion' expands inline on the page; 'modal' opens a clean Case Study modal */
  openMode: 'accordion' | 'modal';
  /** How items appear when closed: 'list' (minimal rows) or 'grid-2' / 'grid-3' cards */
  listLayout?: 'list' | 'grid-2' | 'grid-3';
  /** Allow multiple accordion cards open at once */
  allowMultiple?: boolean;
  /** First item open by default in accordion mode */
  firstOpen?: boolean;
  /** Optional width of the left metadata column in px (default 240) */
  metaWidth?: number;
  width?: string;
  align?: AlignOption;
  items: CaseStudyItem[];
}

export type ContentBlock =
  | HeadingBlock
  | SingleBlock
  | PairBlock
  | GridBlock
  | TextBlock
  | VideoBlock
  | SpacerBlock
  | ButtonsBlock
  | GalleryBlock
  | AccordionBlock
  | TabsBlock
  | MapBlock
  | FormBlock
  | CalloutBlock
  | ContainerBlock
  | CaseStudyBlock
  | CodeBlock;

export type NewBlockPreset =
  | 'container1'
  | 'container2'
  | 'container3'
  | 'caseStudy'
  | 'code'
  | 'heading'
  | 'text'
  | 'single'
  | 'video'
  | 'buttons'
  | 'spacer'
  | 'symbol'
  | 'gallery'
  | 'carousel'
  | 'accordion'
  | 'tabs'
  | 'map'
  | 'form'
  | 'pair'
  | 'grid3'
  | 'grid4'
  | 'textImage'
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
    displayFont: 'Plus Jakarta Sans',
    bodyFont: 'DM Sans',
    bodyFontSize: 14,
    bodyLineHeight: 1.6,
    bodyFontWeight: '400',
    headingWeight: '600',
    headingScale: 1,
    headingTransform: 'none',
    headingLetterSpacing: -0.02,
    gridLayout: 'cols-4',
    homeLayout: 'wireframe',
    maxWidth: '1040px',
    pagePaddingX: 24,
    pagePaddingY: 0,
    contentBoxBg: '',
    contentBoxPadding: 0,
    contentBoxRadius: 0,
    contentBoxBorder: false,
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
