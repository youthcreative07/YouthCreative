export type ThemeCategory = 'Minimalis' | 'Adat' | 'Animasi' | 'Modern' | 'Luxury';

export type ThemeAnimationPreset =
  | 'none'
  | 'gold-dust'
  | 'petals'
  | 'fireflies'
  | 'sparkles'
  | 'lanterns'
  | 'leaves'
  | 'aurora'
  | 'bubbles'
  | 'butterflies'
  | 'confetti';

export type ThemeMotionLevel = 'Tenang' | 'Dinamis' | 'Kaya Animasi';

export type ThemeCoverVariant =
  | 'arch'
  | 'oval'
  | 'double-frame'
  | 'minimal-line'
  | 'heritage-gate'
  | 'diamond'
  | 'editorial-band'
  | 'corner-bracket'
  | 'layered-card'
  | 'ribbon-crest';

export type ThemeOrnamentStyle =
  | 'none'
  | 'lotus'
  | 'gunungan'
  | 'botanical'
  | 'starburst'
  | 'sakura'
  | 'songket'
  | 'lantern'
  | 'waves'
  | 'butterflies'
  | 'monogram-ring'
  | 'crescent';

export type ThemePatternStyle =
  | 'plain'
  | 'linen'
  | 'batik-diamond'
  | 'stripes'
  | 'dots'
  | 'starfield'
  | 'grid-fine'
  | 'radial-glow'
  | 'diagonal-weave'
  | 'arched-lines';

export type ThemeLayoutArchetype =
  | 'editorial-center'
  | 'magazine-split'
  | 'royal-framed'
  | 'cinema-poster'
  | 'garden-arch'
  | 'minimal-grid';

export type PackageTier = 'Basic' | 'Eksklusif';

export type AttendanceStatus = 'Hadir' | 'Tidak Hadir' | 'Masih Ragu';

export type MusicPresetId = 'romantic-piano' | 'acoustic-harp' | 'classic-waltz';

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  accent: string;
  accentInk: string;
  border: string;
  coverOverlay: string;
  isDark: boolean;
}

export type AdatRegionKey =
  | 'jawa'
  | 'sunda'
  | 'minang'
  | 'bali'
  | 'bugis'
  | 'batak'
  | 'palembang'
  | 'aceh'
  | 'betawi'
  | 'banjar'
  | 'melayu'
  | 'madura'
  | 'sasak'
  | 'toraja'
  | 'lampung'
  | 'sumba'
  | 'flores'
  | 'dayak'
  | 'kutai'
  | 'minahasa'
  | 'gorontalo'
  | 'maluku'
  | 'ternate'
  | 'papua'
  | 'asmat'
  | 'raja-ampat';

export type CanvasSectionId =
  | 'cover'
  | 'hero'
  | 'quote'
  | 'couple'
  | 'countdown'
  | 'events'
  | 'gallery'
  | 'gift'
  | 'rsvp'
  | 'footer';

export type CanvasElementShape = 'rect' | 'rounded' | 'circle' | 'arch' | 'outline';

export type ElementAnimationPreset =
  | 'none'
  | 'fade-in'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'bounce-in'
  | 'rotate-in'
  | 'blur-reveal'
  | 'float'
  | 'sway'
  | 'pulse-soft'
  | 'glow-pulse'
  | 'spin-slow'
  | 'ken-burns';

export type SectionScrollTransition =
  | 'luxury'
  | 'fade-up'
  | 'zoom-soft'
  | 'blur-focus'
  | 'mask-slide'
  | 'none';

export type PhotoMotionPreset = 'none' | 'ken-burns' | 'float' | 'glow-pulse' | 'zoom-in';

export interface CustomCanvasElement {
  id: string;
  sectionId: CanvasSectionId | string;
  type: 'text' | 'sticker' | 'divider' | 'shape' | 'image';
  content: string;
  shapeKind?: CanvasElementShape;
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  color?: string;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;
  rotation?: number;
  letterSpacing?: number;
  lineHeight?: number;
  fontFamily?: string;
  fontWeight?: string;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  zIndex?: number;
  locked?: boolean;
  hidden?: boolean;
  animation?: ElementAnimationPreset | string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
}

export interface BlockTransform {
  x?: number; // offset X in px
  y?: number; // offset Y in px
  scale?: number; // scale multiplier (0.5 – 2.0)
  rotation?: number; // rotation in deg (-180 – 180)
  opacity?: number; // 0.1 – 1.0
  align?: 'left' | 'center' | 'right';
  hidden?: boolean;
  text?: string;
  subtext?: string;
  extraText?: string;
  extraText2?: string;
  buttonText?: string;
  imageUrl?: string;
  images?: string[];
  hideIcon?: boolean;
  color?: string;
  bgColor?: string;
  borderColor?: string;
  borderRadius?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: '400' | '500' | '600' | '700';
  italic?: boolean;
  letterSpacing?: number;
  animation?: ElementAnimationPreset | string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
}

export interface SectionDesignOverride {
  hidden?: boolean;
  hideBgImage?: boolean;
  hideOrnaments?: boolean;
  eyebrow?: string;
  heading?: string;
  description?: string;
  bgColor?: string;
  bgImageUrl?: string;
  bgOpacity?: number;
  cardBg?: string;
  cardBorderColor?: string;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  blocks?: Record<string, BlockTransform>;
}

export interface ThemeCustomDesign {
  badgeLabel?: string;
  blankBackdrop?: boolean;
  hideAllOrnaments?: boolean;
  mockupImageUrl?: string;
  backdropImageUrl?: string;
  pavilionImageUrl?: string;
  coverEyebrow?: string;
  coverGreetingLabel?: string;
  coverButtonLabel?: string;
  footerClosingNote?: string;
  footerBrandText?: string;
  portraitFrameStyle?: 'oval-gold' | 'pavilion' | 'arch-floral' | 'arch-starlight';
  coverButtonRounded?: 'rounded-full' | 'rounded-md' | 'rounded-none';
  rsvpIvoryCard?: boolean;
  rsvpCardBg?: string;
  rsvpCardTextColor?: string;
  rsvpCardMutedColor?: string;
  rsvpCardBorderColor?: string;
  backdropOpacity?: number;
  scrollTransition?: SectionScrollTransition;
  photoMotion?: PhotoMotionPreset;
  enableAmbientOnCover?: boolean;
  canvasElements?: CustomCanvasElement[];
  sections?: Partial<Record<CanvasSectionId, SectionDesignOverride>>;
  sectionOrder?: CanvasSectionId[];
}

export interface ThemeTemplate {
  id: string;
  name: string;
  category: ThemeCategory;
  priceBasic: number;
  priceExclusive: number;
  description: string;
  thumbnail: string;
  swatches: string[];
  palette: ThemePalette;
  sampleSlug: string;
  featured?: boolean;
  typographyStyle: 'serif-clean' | 'serif-bold' | 'editorial-soft' | 'heritage';
  animationPreset?: ThemeAnimationPreset;
  motionLevel?: ThemeMotionLevel;
  animationLabel?: string;
  coverVariant?: ThemeCoverVariant;
  ornamentStyle?: ThemeOrnamentStyle;
  patternStyle?: ThemePatternStyle;
  layoutArchetype?: ThemeLayoutArchetype;
  adatRegion?: AdatRegionKey;
  regionLabel?: string;
  customDesign?: ThemeCustomDesign;
  updatedAt?: string;
}

export interface CouplePerson {
  nickname: string;
  fullName: string;
  titlePrefix?: string;
  parentsLabel: string;
  instagram: string;
  photoUrl: string;
  photoPosition?: string;
}

export interface EventDetail {
  label: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm or 'Selesai'
  venue: string;
  address: string;
  mapsUrl: string;
}

export interface LoveStoryItem {
  id: string;
  year: string;
  title: string;
  story: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface GiftAddress {
  recipient: string;
  phone: string;
  address: string;
}

export type GuestGroup = 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP' | 'Lainnya';

export interface GuestItem {
  id: string;
  name: string;
  phone?: string;
  group: GuestGroup;
  sent: boolean;
  createdAt: string;
}

export interface Invitation {
  id: string;
  slug: string;
  themeId: string;
  packageTier: PackageTier;
  isPublished: boolean;
  clientAccessKey?: string;
  guestList?: GuestItem[];
  waTemplate?: string;
  heroPhoto: string;
  galleryPhotos: string[];
  quote: {
    text: string;
    source: string;
  };
  groom: CouplePerson;
  bride: CouplePerson;
  akad: EventDetail;
  resepsi: EventDetail;
  liveStreamUrl: string;
  loveStory: LoveStoryItem[];
  bankAccounts: BankAccount[];
  giftAddress: GiftAddress;
  music: {
    preset: MusicPresetId;
    title: string;
    customUrl?: string;
  };
  updatedAt: string;
}

export interface RsvpEntry {
  id: string;
  invitationSlug: string;
  guestName: string;
  status: AttendanceStatus;
  guestCount: number;
  message: string;
  createdAt: string;
}

export interface SiteStatItem {
  id: string;
  value: string;
  label: string;
}

export interface PricingPackageContent {
  eyebrow: string;
  title: string;
  priceLabel: string;
  description: string;
  features: string[];
  buttonLabel: string;
}

export interface ComparisonFeatureRow {
  id: string;
  label: string;
  basic: string; // 'yes' | 'no' | custom text
  exclusive: string; // 'yes' | 'no' | custom text
}

export interface SiteContent {
  studioName: string;
  studioLogoUrl?: string;
  whatsappNumber: string;
  nav: {
    catalogLabel: string;
    pricingLabel: string;
    demoLabel: string;
    adminLabel: string;
    ctaLabel: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    imageUrl: string;
    imageAlt: string;
    visualMode?: 'image' | 'latest-mockup';
    mockupThemeId?: string;
    stats: SiteStatItem[];
  };
  catalog: {
    heading: string;
    description: string;
  };
  pricing: {
    heading: string;
    description: string;
    basic: PricingPackageContent;
    exclusive: PricingPackageContent;
    comparisonHeadingBasic: string;
    comparisonHeadingExclusive: string;
    comparisonRows: ComparisonFeatureRow[];
  };
  footer: {
    description: string;
    copyrightText: string;
  };
  floatingWaLabel: string;
}

export interface AppDatabase {
  schemaVersion: number;
  exportedAt?: string;
  siteContent?: SiteContent;
  themes: ThemeTemplate[];
  invitations: Invitation[];
  rsvps: RsvpEntry[];
}
