export type ThemeCategory =
  | 'Sora'
  | 'Dalkom'
  | 'Kintsugi'
  | 'Minimalis'
  | 'Adat'
  | 'Animasi'
  | 'Modern'
  | 'Luxury';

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

export type PackageTier = 'Sora' | 'Dalkom' | 'Kintsugi' | (string & {});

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

export type InvitationFeatureWidgetKind =
  | 'maps'
  | 'countdown'
  | 'music'
  | 'share'
  | 'rsvp'
  | 'reply'
  | 'story'
  | 'envelope'
  | 'gift'
  | 'autoscroll'
  | 'revisions'
  | 'gallery'
  | 'clientAdmin'
  | 'qr'
  | 'livestream'
  | 'fontColor';

export interface CustomCanvasElement {
  id: string;
  sectionId: CanvasSectionId | string;
  type: 'text' | 'sticker' | 'divider' | 'shape' | 'image' | 'feature';
  featureKind?: InvitationFeatureWidgetKind;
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
  padding?: number;
  boxShadow?: string;
  locked?: boolean;
  hidden?: boolean;
  animation?: ElementAnimationPreset | string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
  animations?: ElementAnimationLayer[];
}

export interface ElementAnimationLayer {
  id: string;
  preset: ElementAnimationPreset | 'custom';
  label?: string;
  duration: number;
  delay: number;
  iterationCount: 'once' | 'infinite' | number;
  direction?: 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
  easing?: string;
  fromX?: number;
  fromY?: number;
  toX?: number;
  toY?: number;
  fromScale?: number;
  toScale?: number;
  fromRotate?: number;
  toRotate?: number;
  fromOpacity?: number;
  toOpacity?: number;
  fromBlur?: number;
  toBlur?: number;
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
  borderWidth?: number;
  borderRadius?: number;
  padding?: number;
  lineHeight?: number;
  width?: number;
  height?: number;
  boxShadow?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: '400' | '500' | '600' | '700';
  italic?: boolean;
  letterSpacing?: number;
  animation?: ElementAnimationPreset | string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
  animations?: ElementAnimationLayer[];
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

export interface CustomFeaturePage {
  id: string;
  featureKind: InvitationFeatureWidgetKind;
  eyebrow?: string;
  heading: string;
  description?: string;
  bgColor?: string;
  bgImageUrl?: string;
  bgOpacity?: number;
  cardBg?: string;
  cardBorderColor?: string;
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  borderRadius?: number;
  padding?: number;
  fontFamily?: string;
  headingSize?: number;
  hideHeader?: boolean;
  hideCard?: boolean;
  hideBgImage?: boolean;
  hidden?: boolean;
  blocks?: Record<string, BlockTransform>;
}

export interface FeatureCatalogOverride {
  title?: string;
  shortLabel?: string;
  description?: string;
}

export interface CustomFeatureItem {
  id: string;
  title: string;
  shortLabel: string;
  description?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  enabled: boolean;
}

export interface LiveNodeOverride {
  label?: string;
  text?: string;
  imageUrl?: string;
  color?: string;
  bgColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: '400' | '500' | '600' | '700';
  italic?: boolean;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  padding?: number;
  opacity?: number;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  hidden?: boolean;
  boxShadow?: string;
  animation?: ElementAnimationPreset | string;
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
  portraitFrameStyle?: 'none' | 'oval-gold' | 'pavilion' | 'arch-floral' | 'arch-starlight';
  coverButtonRounded?: 'rounded-full' | 'rounded-md' | 'rounded-none';
  rsvpIvoryCard?: boolean;
  rsvpCardBg?: string;
  rsvpCardTextColor?: string;
  rsvpCardMutedColor?: string;
  rsvpCardBorderColor?: string;
  accentColor?: string;
  backdropOpacity?: number;
  scrollTransition?: SectionScrollTransition;
  photoMotion?: PhotoMotionPreset;
  enableAmbientOnCover?: boolean;
  canvasElements?: CustomCanvasElement[];
  sections?: Partial<Record<CanvasSectionId, SectionDesignOverride>>;
  sectionOrder?: CanvasSectionId[];
  customPages?: CustomFeaturePage[];
  hiddenAnimationPresets?: string[];
  customAnimationPresets?: ElementAnimationLayer[];
  hiddenBuiltInFeatures?: InvitationFeatureWidgetKind[];
  featureCatalogOverrides?: Partial<Record<InvitationFeatureWidgetKind, FeatureCatalogOverride>>;
  customFeatures?: CustomFeatureItem[];
  customFonts?: string[];
  liveOverrides?: Record<string, LiveNodeOverride>;
  globalFontFamily?: string;
  globalBgColor?: string;
  globalTextColor?: string;
  globalMutedColor?: string;
  globalCardBg?: string;
  globalCardBorder?: string;
  globalBorderRadius?: number;
}

export interface ThemeTemplate {
  id: string;
  name: string;
  category: ThemeCategory;
  priceBasic: number;
  priceExclusive: number;
  discountPercent?: number;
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
  hasPendingApproval?: boolean;
  pendingDraft?: ThemePendingDraft;
  approvedAt?: string;
  updatedAt?: string;
}

export interface ThemeOverrideSnapshot {
  name?: string;
  category?: ThemeCategory;
  palette?: ThemePalette;
  swatches?: string[];
  typographyStyle?: ThemeTemplate['typographyStyle'];
  animationPreset?: ThemeAnimationPreset;
  motionLevel?: ThemeMotionLevel;
  coverVariant?: ThemeCoverVariant;
  ornamentStyle?: ThemeOrnamentStyle;
  patternStyle?: ThemePatternStyle;
  layoutArchetype?: ThemeLayoutArchetype;
  customDesign?: ThemeCustomDesign;
}

export interface ThemePendingDraft {
  savedAt: string;
  note?: string;
  theme: Omit<ThemeTemplate, 'pendingDraft' | 'hasPendingApproval' | 'approvedAt'>;
}

export interface InvitationPendingDraft {
  savedAt: string;
  note?: string;
  invitation: Partial<
    Omit<Invitation, 'pendingDraft' | 'hasPendingApproval' | 'approvalStatus' | 'approvedAt'>
  >;
  themeOverride?: ThemeOverrideSnapshot;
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

export type AutoScrollSpeed = 'lambat' | 'sedang' | 'cepat';

export interface InvitationFeaturesConfig {
  // 1. Navigasi Maps
  showMapsButton?: boolean;
  mapsButtonLabel?: string;
  // 2. Countdown & Save to Calendar
  showCountdown?: boolean;
  showSaveCalendar?: boolean;
  calendarButtonLabel?: string;
  icsButtonLabel?: string;
  // 3. Musik Latar Custom
  showMusic?: boolean;
  musicLabel?: string;
  // 4. Tombol Share Cepat
  showShareButton?: boolean;
  shareButtonLabel?: string;
  shareMessageTemplate?: string;
  // Personalisasi gaya klien (sinkron lewat Supabase)
  accentColor?: string;
  fontId?: string;
  // 5. RSVP & Buku Ucapan (Real-time)
  showRsvp?: boolean;
  rsvpHeading?: string;
  rsvpSubtitle?: string;
  rsvpButtonLabel?: string;
  // 6. Balas Ucapan & Stiker Ucapan
  allowWishReply?: boolean;
  allowWishStickers?: boolean;
  replyButtonLabel?: string;
  wishStickers?: string[];
  // 7. Love Story
  showLoveStory?: boolean;
  loveStoryHeading?: string;
  // 8. Amplop Digital (Cashless)
  showDigitalEnvelope?: boolean;
  envelopeHeading?: string;
  envelopeCopyLabel?: string;
  // 9. Kado Fisik (Gift Registry)
  showGiftRegistry?: boolean;
  giftRegistryHeading?: string;
  giftRegistryNote?: string;
  giftCopyLabel?: string;
  // 10. Fitur Auto Scroll
  enableAutoScroll?: boolean;
  autoScrollSpeed?: AutoScrollSpeed;
  autoScrollLabel?: string;
  // 11. Revisi Tanpa Batas (hingga hari H)
  unlimitedRevisions?: boolean;
  revisionsLabel?: string;
  revisionsNote?: string;
  // 12. Galeri Foto HD (hingga 20+ foto)
  showGallery?: boolean;
  galleryHeading?: string;
  galleryLimit?: number;
  // 13. Panel Admin Mandiri (Self-Service)
  enableClientDashboard?: boolean;
  // 14. QR Check-in Tamu
  showQrCheckin?: boolean;
  qrCheckinLabel?: string;
  qrCheckinNote?: string;
  // 15. Live Streaming & Link Video Pre-wedding
  showLiveStream?: boolean;
  liveStreamLabel?: string;
  showPreweddingVideo?: boolean;
  preweddingVideoLabel?: string;
  preweddingVideoUrl?: string;
}

export interface Invitation {
  id: string;
  orderCode?: string;
  slug: string;
  themeId: string;
  packageTier: PackageTier;
  isPublished: boolean;
  clientAccessKey?: string;
  clientEmail?: string;
  ownerUserId?: string;
  clientAccount?: {
    userId?: string;
    email?: string;
    updatedAt?: string;
  };
  guestList?: GuestItem[];
  waTemplate?: string;
  features?: InvitationFeaturesConfig;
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
  customThemeOverride?: ThemeOverrideSnapshot;
  hasPendingApproval?: boolean;
  pendingDraft?: InvitationPendingDraft;
  approvalStatus?: 'draft' | 'pending' | 'approved';
  approvedAt?: string;
  updatedAt: string;
}

export interface RsvpReply {
  id: string;
  authorName: string;
  message: string;
  sticker?: string;
  createdAt: string;
}

export interface RsvpEntry {
  id: string;
  invitationSlug: string;
  guestName: string;
  status: AttendanceStatus;
  guestCount: number;
  message: string;
  sticker?: string;
  replies?: RsvpReply[];
  createdAt: string;
}

export interface SiteStatItem {
  id: string;
  value: string;
  label: string;
}

export interface PricingPackageContent {
  enabled?: boolean;
  eyebrow: string;
  title: string;
  priceLabel: string;
  normalPriceLabel?: string;
  normalPrice?: number;
  discountPercent?: number;
  promoPrice?: number;
  promoEnabled?: boolean;
  badge?: string;
  hanja?: string;
  description: string;
  features: string[];
  buttonLabel: string;
}

export interface ComparisonFeatureRow {
  id: string;
  label: string;
  sora: string; // 'Ya' | 'Tidak' | custom text
  dalkom: string;
  kintsugi: string;
}

export type HeroCtaAction = 'katalog' | 'harga' | 'demo' | 'order' | 'whatsapp';

export interface SiteAppearance {
  bgColor: string;
  altBgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  highlightColor: string;
}

export interface SitePromoBanner {
  enabled: boolean;
  badge?: string;
  text: string;
  ctaLabel?: string;
  ctaAction?: HeroCtaAction;
}

export interface SiteClientGuideStep {
  id: string;
  num: string;
  title: string;
  desc: string;
}

export interface SiteClientGuideContent {
  visible?: boolean;
  eyebrow: string;
  heading: string;
  steps: SiteClientGuideStep[];
  ctaLabel: string;
  helpLabel: string;
}

export interface SiteOrderFormContent {
  title: string;
  subtitle: string;
  directOptionLabel?: string;
  inquiryOptionLabel?: string;
  backLabel?: string;
  nameLabel: string;
  waLabel: string;
  themeLabel: string;
  packageLabel: string;
  dateLabel: string;
  notesLabel: string;
  submitButtonLabel: string;
  successTitle: string;
  waConfirmButtonLabel: string;
  inquiryTitle?: string;
  inquiryNameLabel?: string;
  inquiryWaLabel?: string;
  inquiryThemeLabel?: string;
  inquiryPackageLabel?: string;
  inquiryQuestionLabel?: string;
  inquiryPlaceholder?: string;
  inquirySubmitLabel?: string;
  inquiryQuickPrompts?: string[];
}

export interface SitePaymentMethodItem {
  id: string;
  name: string;
  category: 'Transfer Bank' | 'QRIS' | 'E-Wallet' | 'Lainnya';
  accountNumber: string;
  accountHolder: string;
  active: boolean;
}

export interface SiteContent {
  studioName: string;
  navTagline?: string;
  studioLogoUrl?: string;
  whatsappNumber: string;
  featuredInvitationSlug?: string;
  appearance?: SiteAppearance;
  promoBanner?: SitePromoBanner;
  paymentMethods?: SitePaymentMethodItem[];
  hiddenThemeIds?: string[];
  nav: {
    catalogLabel: string;
    pricingLabel: string;
    demoLabel: string;
    portalLabel?: string;
    adminLabel: string;
    ctaLabel: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    primaryCtaAction?: HeroCtaAction;
    secondaryCtaLabel: string;
    secondaryCtaAction?: HeroCtaAction;
    imageUrl: string;
    imageAlt: string;
    visualMode?: 'image' | 'latest-mockup';
    mockupThemeId?: string;
    mockupBadgeLabel?: string;
    mockupPreviewButtonLabel?: string;
    showStats?: boolean;
    stats: SiteStatItem[];
  };
  catalog: {
    visible?: boolean;
    eyebrow?: string;
    heading: string;
    description: string;
    searchPlaceholder?: string;
    allFilterLabel?: string;
    filterCategories?: ThemeCategory[];
    defaultBadgeLabel?: string;
    previewButtonLabel?: string;
    orderButtonLabel?: string;
    emptyMessage?: string;
  };
  pricing: {
    visible?: boolean;
    eyebrow?: string;
    heading: string;
    description: string;
    promoNote?: string;
    sora: PricingPackageContent;
    dalkom: PricingPackageContent;
    kintsugi: PricingPackageContent;
    showComparisonTable?: boolean;
    comparisonFeatureHeading?: string;
    comparisonHeadingSora: string;
    comparisonHeadingDalkom: string;
    comparisonHeadingKintSugi: string;
    comparisonRows: ComparisonFeatureRow[];
  };
  clientGuide?: SiteClientGuideContent;
  orderForm?: SiteOrderFormContent;
  footer: {
    description: string;
    copyrightText: string;
    portalLabel?: string;
  };
  showFloatingWa?: boolean;
  floatingWaLabel: string;
  floatingWaSelectedPrefix?: string;
}

export interface AppDatabase {
  schemaVersion: number;
  exportedAt?: string;
  siteContent?: SiteContent;
  themes: ThemeTemplate[];
  invitations: Invitation[];
  rsvps: RsvpEntry[];
}
