export type AppRoute =
  | 'home'
  | 'cards'
  | 'blog'
  | 'contact'
  | 'signin'
  | 'signup'
  | 'dashboard'
  | 'add-funds'
  | 'admin';

export type AccentTheme = 'emerald' | 'sapphire' | 'gold' | 'crimson';

export type CardStyleTheme =
  | 'obsidian'
  | 'gold'
  | 'platinum'
  | 'emerald'
  | 'crimson'
  | 'slate'
  | 'bronze';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  country: string;
  balance: number;
  totalSpent: number;
  totalDeposited: number;
  ordersCount: number;
  status: 'active' | 'blocked';
  isAdmin?: boolean;
  isPrimaryAdmin?: boolean;
  photoURL?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface AuthStatus {
  adminSetupRequired: boolean;
  adminEmail: string;
  envManaged: boolean;
}

export interface CardProduct {
  id: string;
  title: string;
  category: string;
  network: string;
  description: string;
  imageUrl?: string;
  cardBalance: number;
  price: number;
  taxFee: number;
  availablePieces: number;
  styleTheme: CardStyleTheme;
  featured: boolean;
  isActive: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CardStockSlot {
  id: string;
  productId: string;
  label: string;
  status: 'available' | 'sold';
  soldToUid?: string;
  orderId?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface CardStockSecret {
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
  pin?: string;
  billingAddress?: string;
  notes?: string;
  updatedAtMs?: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  productId: string;
  productTitle: string;
  category: string;
  quantity: number;
  unitBalance: number;
  unitPrice: number;
  unitTax: number;
  totalPaid: number;
  stockIds: string[];
  status: 'delivered' | 'refunded';
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  method: string;
  amount: number;
  approvedAmount?: number;
  transactionRef?: string;
  hasProof: boolean;
  proofFileName?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  timerExpiresAtMs: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface BlogPost {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage: string;
  author: string;
  readTime: string;
  publishedDate: string;
  published: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ClientReview {
  id: string;
  clientName: string;
  role: string;
  country: string;
  rating: number;
  comment: string;
  cardUsed?: string;
  isActive: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ContactMessage {
  id: string;
  userId?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  accountTitle: string;
  accountUid: string;
  secondaryDetail?: string;
  instructions: string;
  qrImageUrl?: string;
  currencyNote?: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  imageUrl?: string;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface ServiceItem {
  num: string;
  title: string;
  body: string;
}

export interface HighlightItem {
  title: string;
  body: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SiteConfig {
  accentTheme: AccentTheme;
  brandName: string;
  tagline: string;
  logoImageUrl: string;
  // Navigation & CTA labels
  navHome: string;
  navCards: string;
  navBlog: string;
  navContact: string;
  navSignIn: string;
  navSignUp: string;
  navAddFunds: string;
  navDashboard: string;
  // Hero
  heroEyebrow: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  heroCardLabel: string;
  heroCardSublabel: string;
  showHeroStats: boolean;
  heroStats: StatItem[];
  // Pricing / deposit note
  defaultTaxFee: number;
  exchangeRateNote: string;
  // Featured & Cards catalog
  featuredKicker: string;
  featuredHeading: string;
  featuredSubtitle: string;
  viewAllCardsLabel: string;
  cardsPageKicker: string;
  cardsPageHeading: string;
  cardsPageSubtitle: string;
  emptyCardsText: string;
  buyNowLabel: string;
  outOfStockLabel: string;
  balanceLabel: string;
  priceLabel: string;
  availableLabel: string;
  totalLabel: string;
  // Services
  servicesKicker: string;
  servicesHeading: string;
  servicesSubtitle: string;
  services: ServiceItem[];
  // About
  aboutKicker: string;
  aboutTitle: string;
  aboutBody: string;
  aboutImageUrl: string;
  aboutCtaLabel: string;
  aboutHighlights: HighlightItem[];
  // Executive leadership (Home page only)
  showTeamSection: boolean;
  teamKicker: string;
  teamHeading: string;
  teamSubtitle: string;
  teamFounder: TeamMember;
  teamDirector: TeamMember;
  // Reviews & Blog
  reviewsKicker: string;
  reviewsHeading: string;
  blogKicker: string;
  blogHeading: string;
  readAllStoriesLabel: string;
  blogPageSubtitle: string;
  // Contact & FAQs
  contactKicker: string;
  contactHeading: string;
  contactSubtitle: string;
  contactPhoneLabel: string;
  contactPhone: string;
  contactEmailLabel: string;
  contactEmail: string;
  contactTicketTitle: string;
  contactTicketNote: string;
  contactFormHeading: string;
  contactFormSubtitle: string;
  faqs: FaqItem[];
  // Add Funds
  addFundsKicker: string;
  addFundsHeading: string;
  step1Label: string;
  step2Label: string;
  step2Heading: string;
  step2Subtitle: string;
  submitProofButton: string;
  timerMinutes: number;
  // Auth Page
  signInTitle: string;
  signInSubtitle: string;
  signUpTitle: string;
  signUpSubtitle: string;
  authFooterNote: string;
  // Footer
  footerExploreHeading: string;
  footerAccountHeading: string;
  footerContactHeading: string;
  footerPaymentLabel: string;
  footerPaymentValue: string;
  footerDescription: string;
  footerLegalNote: string;
  copyrightText: string;
  // Payment rails & social links
  paymentMethods: PaymentMethodConfig[];
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
    google: string;
    github: string;
    linkedin: string;
  };
}

export interface AdminOverviewPayload {
  adminEmail: string;
  envManaged: boolean;
  users: UserProfile[];
  deposits: DepositRequest[];
  orders: OrderRecord[];
  products: CardProduct[];
  blogs: BlogPost[];
  reviews: ClientReview[];
  messages: ContactMessage[];
  siteConfig: Partial<SiteConfig>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  detail?: string;
}
