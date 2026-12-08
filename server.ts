import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'darkmart.json');
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'darkmart804.uk@gmail.com')
  .trim()
  .toLowerCase();

// Ephemeral CSPRNG fallback if SESSION_SECRET is unset (never written to disk)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 3; // 3 days
const revokedTokens = new Set<string>();

// ==================== TYPES ====================

interface StoredUser {
  uid: string;
  fullName: string;
  email: string;
  country: string;
  balance: number;
  totalSpent: number;
  totalDeposited: number;
  ordersCount: number;
  status: 'active' | 'blocked';
  isAdmin: boolean;
  isPrimaryAdmin?: boolean;
  photoURL: string;
  passwordSalt: string;
  passwordHash: string;
  passwordVersion: number;
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredCardProduct {
  id: string;
  title: string;
  category: string;
  network: string;
  description: string;
  imageUrl: string;
  cardBalance: number;
  price: number;
  taxFee: number;
  availablePieces: number;
  styleTheme: 'obsidian' | 'gold' | 'platinum' | 'emerald' | 'crimson' | 'slate' | 'bronze';
  featured: boolean;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredCardSecret {
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
  pin: string;
  billingAddress: string;
  notes: string;
  updatedAtMs: number;
}

interface StoredCardStock {
  id: string;
  productId: string;
  label: string;
  status: 'available' | 'sold';
  soldToUid: string;
  orderId: string;
  secret: StoredCardSecret;
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredOrder {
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
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredDeposit {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  method: string;
  amount: number;
  approvedAmount: number;
  transactionRef: string;
  hasProof: boolean;
  proofFileName: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  timerExpiresAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredBlog {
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
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredReview {
  id: string;
  clientName: string;
  role: string;
  country: string;
  rating: number;
  comment: string;
  cardUsed: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoredMessage {
  id: string;
  userId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAtMs: number;
  updatedAtMs: number;
}

interface StoreData {
  adminEmail: string;
  adminClaimed: boolean;
  adminSalt: string;
  adminHash: string;
  adminPasswordVersion: number;
  siteConfig: Record<string, unknown>;
  users: StoredUser[];
  cardProducts: StoredCardProduct[];
  cardStock: StoredCardStock[];
  orders: StoredOrder[];
  deposits: StoredDeposit[];
  depositProofs: Record<string, { userId: string; imageData: string; createdAtMs: number }>;
  blogs: StoredBlog[];
  reviews: StoredReview[];
  messages: StoredMessage[];
}

interface AuthContext {
  uid: string;
  email: string;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  jti: string;
}

type AuthedRequest = Request & { auth?: AuthContext };

// ==================== CRYPTO & SANITIZATION ====================

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, s, 64).toString('hex');
  return { salt: s, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!salt || !expectedHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: {
  uid: string;
  email: string;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  pv: number;
}): string {
  const body = {
    ...payload,
    jti: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): {
  uid: string;
  email: string;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  pv: number;
  jti: string;
  exp: number;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!constantTimeStringEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (typeof parsed.jti !== 'string' || revokedTokens.has(parsed.jti)) return null;
    if (typeof parsed.uid !== 'string' || typeof parsed.email !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeUrl(val: unknown, maxLen: number, allowImageData = false): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') && !trimmed.includes('..')) {
    return trimmed;
  }
  if (allowImageData && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

function maskCard(raw: string): string {
  const clean = raw.replace(/\s+/g, '');
  if (clean.length <= 4) return `•••• ${clean}`;
  return `Ending •••• ${clean.slice(-4)}`;
}

function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

const VALID_CARD_THEMES = new Set([
  'obsidian',
  'gold',
  'platinum',
  'emerald',
  'crimson',
  'slate',
  'bronze',
]);

// ==================== RATE LIMITER ====================

const authAttempts = new Map<string, number[]>();

function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  const ip =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : '') ||
    req.socket.remoteAddress ||
    'local';
  const now = Date.now();
  const windowMs = 5 * 60 * 1000;
  const list = (authAttempts.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= 40) {
    res.status(429).json({ error: 'Too many authentication attempts. Please wait a few minutes.' });
    return;
  }
  list.push(now);
  authAttempts.set(ip, list);
  next();
}

// ==================== DEFAULT SEED DATA ====================

function createDefaultSiteConfig(): Record<string, unknown> {
  return {
    accentTheme: 'emerald',
    brandName: 'Dark Mart',
    tagline: 'Global Virtual Prepaid Cards',
    logoImageUrl: '',
    navHome: 'Home',
    navCards: 'Cards',
    navBlog: 'Blog',
    navContact: 'Contact Us',
    navSignIn: 'Sign In',
    navSignUp: 'Sign Up',
    navAddFunds: 'Add Funds',
    navDashboard: 'Dashboard',
    heroEyebrow: 'Global Virtual Card Commerce',
    heroHeadline: 'Global Virtual Cards, Built for Everyday Digital Payments.',
    heroSubtitle:
      'Purchase verified virtual prepaid cards for online shopping, software subscriptions, gaming top-ups, and international payments. Fund your wallet easily via RedotPay and access your cards in your personal dashboard.',
    heroPrimaryCta: 'Browse Virtual Cards',
    heroSecondaryCta: 'Fund Wallet via RedotPay',
    heroImageUrl: '',
    heroCardLabel: 'Dark Mart Virtual Series',
    heroCardSublabel: 'Verified cards · Direct RedotPay funding',
    showHeroStats: false,
    heroStats: [],
    defaultTaxFee: 0,
    exchangeRateNote:
      'Send funds via RedotPay in USD/USDT and upload your payment screenshot below to credit your wallet.',
    featuredKicker: 'Virtual Catalog',
    featuredHeading: 'Global Virtual Cards',
    featuredSubtitle:
      'Choose any card below, adjust quantity, and purchase directly from your account balance.',
    viewAllCardsLabel: 'View All Cards',
    cardsPageKicker: 'Virtual Card Catalog',
    cardsPageHeading: 'Global Virtual Cards',
    cardsPageSubtitle:
      'Pick the card you need, choose your quantity, and order directly from your wallet balance.',
    emptyCardsText: 'New virtual cards will appear here as soon as they are added in the Admin Panel.',
    buyNowLabel: 'Buy Now',
    outOfStockLabel: 'Out of Stock',
    balanceLabel: 'Balance',
    priceLabel: 'Price',
    availableLabel: 'available',
    totalLabel: 'Total',
    servicesKicker: 'What We Provide',
    servicesHeading: 'Our Services',
    servicesSubtitle:
      'We provide reliable, verified virtual prepaid card services tailored for personal, gaming, creative, and business use.',
    services: [
      {
        num: '01',
        title: 'Online Shopping Virtual Cards',
        body: 'We provide ready-to-use virtual cards that work smoothly across international online stores, fashion retailers, marketplaces, and digital subscriptions.',
      },
      {
        num: '02',
        title: 'Gaming & Top-Up Cards',
        body: 'We supply trusted prepaid cards for PUBG UC, Free Fire diamonds, console stores, and digital gaming bundles whenever you need them.',
      },
      {
        num: '03',
        title: 'Creator & Software Billing Cards',
        body: 'We offer dedicated prepaid cards ideal for cloud hosting, design apps, domains, ad tools, and freelance software renewals with clean balance control.',
      },
      {
        num: '04',
        title: 'Travel & Hotel Booking Cards',
        body: 'We provide higher-balance prepaid cards suitable for flights, hotel reservations, airport lounges, and international ride apps.',
      },
      {
        num: '05',
        title: 'Direct RedotPay Wallet Funding',
        body: 'We make funding simple — scan our RedotPay QR code or copy our UID, upload your transfer screenshot, and get your wallet credited directly.',
      },
      {
        num: '06',
        title: 'Dedicated Customer Support',
        body: 'We assist every buyer with card selection, custom quantity orders, RedotPay verification updates, and private dashboard delivery.',
      },
    ],
    aboutKicker: 'Who We Are',
    aboutTitle: 'About Dark Mart',
    aboutBody:
      'Dark Mart is a transparent digital commerce platform built around verified virtual prepaid cards. Every account starts with a clean USD wallet funded smoothly via RedotPay receipt verification. Once approved, buyers pick the exact card and quantity they need, receive full credentials in their private dashboard, and track every order and deposit in one place.',
    aboutImageUrl: '',
    aboutCtaLabel: 'Reach Our Support Desk',
    aboutHighlights: [
      {
        title: 'Verified Card Inventory',
        body: 'Every virtual card we offer is checked and delivered privately inside your personal account vault.',
      },
      {
        title: 'Direct Honest Pricing',
        body: 'Pay the exact listed card price shown on each card with zero hidden surprises.',
      },
    ],
    showTeamSection: true,
    teamKicker: 'Leadership',
    teamHeading: 'Executive Leadership',
    teamSubtitle:
      'Guided by dedicated operators committed to dependable prepaid card service and responsive support.',
    teamFounder: {
      name: 'Lukas Weber',
      role: 'Founder & CEO',
      bio: 'Leads international prepaid card partnerships, RedotPay settlement standards, and long-term platform strategy.',
      imageUrl: '',
    },
    teamDirector: {
      name: 'Jonas Lindner',
      role: 'Managing Director',
      bio: 'Oversees card vault inventory, deposit verification, and quality assurance for buyers worldwide.',
      imageUrl: '',
    },
    reviewsKicker: 'Verified Buyers',
    reviewsHeading: 'What Card Buyers Say',
    blogKicker: 'Customer Stories',
    blogHeading: 'Latest Buyer Reactions & Blogs',
    readAllStoriesLabel: 'Read All Stories',
    blogPageSubtitle:
      'Real purchase experiences and reactions from card buyers across online shopping, gaming, travel, and creator tools.',
    contactKicker: 'Support Desk',
    contactHeading: 'Contact Dark Mart',
    contactSubtitle:
      'Need help with a RedotPay deposit, virtual card order, or bulk request? Reach us directly or send a message straight to our inbox.',
    contactPhoneLabel: 'Phone (Germany)',
    contactPhone: '+49 30 8941 2600',
    contactEmailLabel: 'Email',
    contactEmail: '',
    contactTicketTitle: 'Deposit & Order Support',
    contactTicketNote:
      'Every message submitted here goes straight into our Admin Support Inbox for review.',
    contactFormHeading: 'Send a Support Message',
    contactFormSubtitle:
      'Include your order ID or RedotPay reference if asking about a specific transaction.',
    faqs: [
      {
        q: 'How do I add funds to my wallet?',
        a: 'Sign in, open Add Funds from the top bar or three-dot menu, scan our RedotPay QR code or copy our RedotPay UID, send your transfer, and upload the receipt screenshot.',
      },
      {
        q: 'How do I receive my purchased virtual card?',
        a: 'As soon as you click Buy Now with enough wallet balance, your card credentials unlock inside Dashboard → My Purchased Cards.',
      },
      {
        q: 'Can I buy multiple cards in a single order?',
        a: 'Yes. Use the minus and plus quantity buttons on any virtual card to purchase multiple pieces at once based on available stock.',
      },
    ],
    addFundsKicker: 'RedotPay Wallet Funding',
    addFundsHeading: 'Add Funds',
    step1Label: 'Step 01 · Send Payment',
    step2Label: 'Step 02 · Submit Receipt',
    step2Heading: 'Upload Payment Screenshot',
    step2Subtitle:
      'After completing your transfer, attach the screenshot below to submit for verification and start the countdown timer.',
    submitProofButton: 'Submit Screenshot & Start Timer',
    timerMinutes: 10,
    signInTitle: 'Sign In',
    signInSubtitle: 'Sign in with your registered email address and password.',
    signUpTitle: 'Create Account',
    signUpSubtitle: 'Open your wallet to fund via RedotPay and purchase virtual cards.',
    authFooterNote: 'Both customer and admin accounts sign in securely with Email & Password.',
    footerExploreHeading: 'Explore',
    footerAccountHeading: 'Account',
    footerContactHeading: 'Direct Desk',
    footerPaymentLabel: 'Accepted Deposit Rail:',
    footerPaymentValue: 'RedotPay',
    footerDescription:
      'Virtual prepaid cards storefront with private dashboard delivery and RedotPay wallet funding.',
    footerLegalNote:
      'All prepaid virtual cards are intended strictly for authorized, lawful digital commerce and personal spending.',
    copyrightText: '© 2026 Dark Mart. All rights reserved.',
    paymentMethods: [
      {
        id: 'redotpay',
        name: 'RedotPay',
        accountTitle: 'Dark Mart Commerce',
        accountUid: '1849203746',
        secondaryDetail: 'RedotPay UID Transfer (USD / USDT)',
        instructions:
          'Open your RedotPay app, scan the QR code or transfer directly to our RedotPay UID above. Save your transfer screenshot and upload it below with the exact USD amount.',
        qrImageUrl: '',
        currencyNote: 'RedotPay USD / USDT internal transfer.',
      },
    ],
    socialLinks: {
      facebook: 'https://facebook.com',
      instagram: 'https://instagram.com',
      youtube: 'https://youtube.com',
      google: 'https://google.com',
      github: 'https://github.com',
      linkedin: 'https://linkedin.com',
    },
  };
}

function createStarterProducts(now: number): {
  products: StoredCardProduct[];
  stock: StoredCardStock[];
} {
  const templates: Array<{
    id: string;
    title: string;
    category: string;
    network: string;
    description: string;
    cardBalance: number;
    price: number;
    styleTheme: StoredCardProduct['styleTheme'];
    featured: boolean;
  }> = [
    {
      id: 'card-visa-50',
      title: 'Visa Virtual Prepaid $50',
      category: 'Visa Prepaid',
      network: 'VISA',
      description: 'Smooth acceptance for global online stores, app stores, and everyday digital subscriptions.',
      cardBalance: 50,
      price: 50,
      styleTheme: 'obsidian',
      featured: true,
    },
    {
      id: 'card-mc-100',
      title: 'Mastercard Emerald Virtual $100',
      category: 'Mastercard',
      network: 'MASTERCARD',
      description: 'Trusted virtual prepaid card built for software subscriptions, cloud tools, and international checkouts.',
      cardBalance: 100,
      price: 100,
      styleTheme: 'emerald',
      featured: true,
    },
    {
      id: 'card-plat-250',
      title: 'Platinum Virtual Card $250',
      category: 'Business & Travel',
      network: 'PLATINUM',
      description: 'Higher-balance prepaid card preferred for flight bookings, hotel reservations, and agency tools.',
      cardBalance: 250,
      price: 250,
      styleTheme: 'platinum',
      featured: true,
    },
    {
      id: 'card-pubg-25',
      title: 'PUBG Mobile UC Card $25',
      category: 'Gaming Cards',
      network: 'PUBG UC',
      description: 'Digital voucher card ready for Royale Pass upgrades and in-game UC packs.',
      cardBalance: 25,
      price: 25,
      styleTheme: 'slate',
      featured: true,
    },
    {
      id: 'card-ff-15',
      title: 'Free Fire Diamonds Card $15',
      category: 'Gaming Cards',
      network: 'FREE FIRE',
      description: 'Prepaid voucher card tailored for Free Fire diamond top-ups and seasonal bundles.',
      cardBalance: 15,
      price: 15,
      styleTheme: 'crimson',
      featured: false,
    },
    {
      id: 'card-shop-100',
      title: 'Global Shopping Card $100',
      category: 'Online Shopping',
      network: 'GLOBAL',
      description: 'Dedicated shopping virtual card with fixed balance control for electronics and fashion orders.',
      cardBalance: 100,
      price: 100,
      styleTheme: 'gold',
      featured: false,
    },
  ];

  const products: StoredCardProduct[] = [];
  const stock: StoredCardStock[] = [];

  for (const t of templates) {
    products.push({
      ...t,
      imageUrl: '',
      taxFee: 0,
      availablePieces: 3,
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    });
    for (let i = 1; i <= 3; i++) {
      const suffix = String(1000 + Math.floor(Math.random() * 8999));
      stock.push({
        id: `${t.id}-slot-${i}`,
        productId: t.id,
        label: `Voucher •••• ${suffix}`,
        status: 'available',
        soldToUid: '',
        orderId: '',
        secret: {
          cardNumber: `DM-PREPAID-${t.network.replace(/[^A-Z0-9]/g, '')}-${suffix}`,
          expiry: '12/29',
          cvv: '000',
          holderName: 'DARK MART PREPAID',
          pin: 'REPLACE-IN-ADMIN',
          billingAddress: 'Provided upon official issuance',
          notes: 'Starter voucher template. Replace with your licensed card credentials in Admin Panel → Cards → Vault.',
          updatedAtMs: now,
        },
        createdAtMs: now,
        updatedAtMs: now,
      });
    }
  }

  return { products, stock };
}

function createStarterBlogs(now: number): StoredBlog[] {
  return [
    {
      id: 'blog-shopping-berlin',
      title: '“My $100 Card Worked on the Very First International Checkout”',
      category: 'Buyer Story',
      excerpt:
        'Daniel from Berlin shares how switching to a Dark Mart virtual prepaid card let him order tech gear abroad without bank declines.',
      content:
        'After two consecutive payment declines from his regular debit card on an overseas electronics store, Daniel topped up his Dark Mart wallet through RedotPay and picked up a $100 Mastercard virtual card.\n\nShortly after uploading his RedotPay transfer screenshot, his balance appeared in the dashboard. He placed the order, revealed the card details inside his vault, and completed checkout on the very first attempt.\n\n“Honestly, it was the smoothest purchase I have made all year. Now I always keep a dedicated prepaid card strictly for online shopping so my main bank account stays untouched,” Daniel shared.',
      coverImage: '/src/assets/images/blog_react_shopping_1796652835000.jpg',
      author: 'Daniel K. · Berlin',
      readTime: '3 min read',
      publishedDate: 'May 14, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'blog-gamer-topup',
      title: 'Late-Night Tournament Saved: Fast PUBG UC & Free Fire Cards',
      category: 'Gaming Reaction',
      excerpt:
        'When Tariq needed a last-minute UC card before a weekend squad match, vault delivery got his team ready right on time.',
      content:
        'Waiting hours for manual code sellers right before a tournament lobby opens is every gamer’s worst headache. Tariq from Munich switched to pre-loaded Dark Mart gaming cards after hearing about them from his clan.\n\nUsing RedotPay from his phone, he funded his wallet, bought the $25 PUBG UC card, and unlocked the code inside My Purchased Cards.\n\n“Zero stress, code worked right away, and my whole squad grabbed their Royale Pass before the first match kicked off. Definitely my favorite spot for gaming cards now,” he laughed.',
      coverImage: '/src/assets/images/blog_react_gamer_1796652835817.jpg',
      author: 'Tariq M. · Munich',
      readTime: '3 min read',
      publishedDate: 'May 11, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'blog-freelancer-tools',
      title: 'How a UI Designer Separates Every Client Subscription With Virtual Cards',
      category: 'Creator Review',
      excerpt:
        'Hannah buys separate prepaid cards for Figma, hosting, and stock libraries so project budgets never mix or overcharge.',
      content:
        'Running freelance design projects across multiple clients meant Hannah’s personal card used to get hit with surprise auto-renewals every month.\n\nTwo months ago she started purchasing dedicated $50 and $100 Visa prepaid cards on Dark Mart for each active client retainer. When a project wraps up, there is zero risk of unexpected renewals dragging past the budget.\n\n“I bought my first $50 Visa card just to test it on my cloud hosting bill. It went through smoothly and gave me total peace of mind. I have already ordered seven more,” Hannah shared.',
      coverImage: '/src/assets/images/blog_react_freelancer_1796652837686.jpg',
      author: 'Hannah S. · Zurich',
      readTime: '4 min read',
      publishedDate: 'May 08, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'blog-travel-airport',
      title: 'Airport Lounge & Hotel Check-In Handled With One $250 Platinum Card',
      category: 'Travel Story',
      excerpt:
        'When his flight rerouted through Frankfurt, Marco used a pre-funded $250 virtual card to rebook his stay in seconds.',
      content:
        'Travel disruptions happen at the worst hours. Stuck between connecting flights, Marco needed to book a nearby hotel room and lounge pass quickly without triggering his home bank’s overseas fraud freeze.\n\nHe already had balance sitting in his Dark Mart wallet from an earlier RedotPay deposit. Two taps later, he purchased the Platinum $250 virtual card, copied the number from his dashboard, and had his hotel confirmation on screen before leaving the gate.\n\n“Best decision I made before flying. Having that card approved right away took all the stress out of a delayed evening,” Marco said.',
      coverImage: '/src/assets/images/blog_react_travel_1796652837597.jpg',
      author: 'Marco R. · Milan',
      readTime: '3 min read',
      publishedDate: 'May 04, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'blog-friends-gifting',
      title: 'Why Friends Are Sending Prepaid Virtual Cards Instead of Guessing Gifts',
      category: 'Community',
      excerpt:
        'Amira and Sophie shared how grabbing a $50 shopping card let their friend pick out her own birthday headphones abroad.',
      content:
        'Sending physical gift parcels internationally takes weeks and costs almost as much as the gift itself. For a friend’s birthday, Amira and Sophie teamed up, funded via RedotPay, and bought a $50 Visa Virtual Prepaid card together.\n\n“We opened the vault right at our lunch table and sent her the confirmation. She bought her wireless earbuds online the same afternoon and video-called us to unbox them later that week,” Amira wrote.\n\nSimple, fast, and usable wherever their friends love to shop.',
      coverImage: '/src/assets/images/blog_react_friends_1796652838764.jpg',
      author: 'Amira & Sophie · Toronto',
      readTime: '2 min read',
      publishedDate: 'Apr 29, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'blog-studio-ads',
      title: 'Studio Owner’s Verdict After Purchasing 12 Virtual Cards in One Quarter',
      category: 'Power Buyer',
      excerpt:
        'Omar runs a small digital production studio and shares why our Mastercard Emerald cards became his go-to for online tools.',
      content:
        'Small studios juggle dozens of monthly tools — plugins, stock footage, render credits, and domain names. Omar’s team tested three different card sellers before settling on Dark Mart.\n\n“Every single card we bought here matched its exact balance and activated smoothly on every merchant we use. Deposit review on RedotPay wraps up quickly, and all past orders stay neatly organized in our dashboard,” Omar explained.\n\nAfter twelve trouble-free card purchases in three months, Dark Mart now handles all of his studio’s prepaid digital expenses.',
      coverImage: '/src/assets/images/blog_react_studio_1796652840664.jpg',
      author: 'Omar H. · Dubai',
      readTime: '4 min read',
      publishedDate: 'Apr 24, 2026',
      published: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
  ];
}

function createStarterReviews(now: number): StoredReview[] {
  return [
    {
      id: 'rev-1',
      clientName: 'Maximilian Brandt',
      role: 'Verified Buyer',
      country: 'Berlin, Germany',
      rating: 5,
      comment:
        'Bought the Mastercard Emerald $100 card for my cloud hosting and Adobe renewal. Worked right away without a single decline — easily the best virtual card I have purchased.',
      cardUsed: 'Mastercard Emerald $100',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'rev-2',
      clientName: 'Aisha Al-Mansoor',
      role: 'Verified Buyer',
      country: 'Dubai, UAE',
      rating: 5,
      comment:
        'Ordered two Visa $50 prepaid cards for online shopping. Paid with RedotPay, balance was approved fast, and both cards had full balance ready inside my vault.',
      cardUsed: 'Visa Virtual Prepaid $50',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'rev-3',
      clientName: 'Lukas Hoffmann',
      role: 'Verified Buyer',
      country: 'Munich, Germany',
      rating: 5,
      comment:
        'Purchased the Platinum $250 card for a last-minute hotel booking and flight add-on. Went through on the first try with zero issues. Super reliable cards.',
      cardUsed: 'Platinum Virtual Card $250',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'rev-4',
      clientName: 'Zainab Qureshi',
      role: 'Verified Buyer',
      country: 'Toronto, Canada',
      rating: 5,
      comment:
        'Grabbed the PUBG UC $25 card and a Free Fire $15 card for my brother. Both redeemed smoothly right after purchase. Definitely coming back for more.',
      cardUsed: 'PUBG Mobile UC Card $25',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'rev-5',
      clientName: 'Nico Meier',
      role: 'Verified Buyer',
      country: 'Zurich, Switzerland',
      rating: 5,
      comment:
        'This is my fourth Global Shopping $100 card purchase here. Every single card worked smoothly on international checkouts and arrived straight in my account after clicking buy.',
      cardUsed: 'Global Shopping Card $100',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: 'rev-6',
      clientName: 'Kevin Tan',
      role: 'Verified Buyer',
      country: 'Singapore',
      rating: 5,
      comment:
        'Bought the Visa $50 card to pay for my software subscriptions. Smooth RedotPay deposit confirmation, quick card details, and zero payment rejections.',
      cardUsed: 'Visa Virtual Prepaid $50',
      isActive: true,
      createdAtMs: now,
      updatedAtMs: now,
    },
  ];
}

function createInitialStore(): StoreData {
  const now = Date.now();
  const { products, stock } = createStarterProducts(now);
  return {
    adminEmail: DEFAULT_ADMIN_EMAIL,
    adminClaimed: false,
    adminSalt: '',
    adminHash: '',
    adminPasswordVersion: 1,
    siteConfig: createDefaultSiteConfig(),
    users: [],
    cardProducts: products,
    cardStock: stock,
    orders: [],
    deposits: [],
    depositProofs: {},
    blogs: createStarterBlogs(now),
    reviews: createStarterReviews(now),
    messages: [],
  };
}

// ==================== ATOMIC PERSISTENT STORE ====================

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const fresh = createInitialStore();
      saveStore(fresh);
      return fresh;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const defaults = createInitialStore();
    return {
      ...defaults,
      ...parsed,
      adminEmail: (process.env.ADMIN_EMAIL || parsed.adminEmail || DEFAULT_ADMIN_EMAIL)
        .trim()
        .toLowerCase(),
      siteConfig: {
        ...defaults.siteConfig,
        ...(parsed.siteConfig && typeof parsed.siteConfig === 'object' ? parsed.siteConfig : {}),
      },
      users: Array.isArray(parsed.users) ? parsed.users : [],
      cardProducts: Array.isArray(parsed.cardProducts) ? parsed.cardProducts : defaults.cardProducts,
      cardStock: Array.isArray(parsed.cardStock) ? parsed.cardStock : defaults.cardStock,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      deposits: Array.isArray(parsed.deposits) ? parsed.deposits : [],
      depositProofs:
        parsed.depositProofs && typeof parsed.depositProofs === 'object'
          ? parsed.depositProofs
          : {},
      blogs: Array.isArray(parsed.blogs) ? parsed.blogs : defaults.blogs,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : defaults.reviews,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch (err) {
    console.error('Failed to read store, initializing fresh store:', err);
    const fresh = createInitialStore();
    saveStore(fresh);
    return fresh;
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

const store = loadStore();

function envAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function isAdminSetupRequired(): boolean {
  if (envAdminPassword().length > 0) return false;
  return !store.adminClaimed || !store.adminHash;
}

function activeAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || store.adminEmail || DEFAULT_ADMIN_EMAIL)
    .trim()
    .toLowerCase();
}

function ensureAdminProfile(email: string): StoredUser {
  let adminUser = store.users.find(
    (u) => u.isPrimaryAdmin || u.email.toLowerCase() === email.toLowerCase()
  );
  const now = Date.now();
  if (!adminUser) {
    adminUser = {
      uid: 'admin_primary',
      fullName: 'Dark Mart Admin',
      email: email.toLowerCase(),
      country: 'Germany',
      balance: 0,
      totalSpent: 0,
      totalDeposited: 0,
      ordersCount: 0,
      status: 'active',
      isAdmin: true,
      isPrimaryAdmin: true,
      photoURL: '',
      passwordSalt: '',
      passwordHash: '',
      passwordVersion: store.adminPasswordVersion || 1,
      createdAtMs: now,
      updatedAtMs: now,
    };
    store.users.unshift(adminUser);
    saveStore(store);
  } else {
    let changed = false;
    if (!adminUser.isAdmin) {
      adminUser.isAdmin = true;
      changed = true;
    }
    if (!adminUser.isPrimaryAdmin) {
      adminUser.isPrimaryAdmin = true;
      changed = true;
    }
    if (adminUser.email.toLowerCase() !== email.toLowerCase()) {
      adminUser.email = email.toLowerCase();
      changed = true;
    }
    if (changed) {
      adminUser.updatedAtMs = now;
      saveStore(store);
    }
  }
  return adminUser;
}

function publicUser(u: StoredUser) {
  return {
    uid: u.uid,
    fullName: u.fullName,
    email: u.email,
    country: u.country,
    balance: u.balance,
    totalSpent: u.totalSpent,
    totalDeposited: u.totalDeposited,
    ordersCount: u.ordersCount,
    status: u.status,
    isAdmin: Boolean(u.isAdmin || u.isPrimaryAdmin),
    isPrimaryAdmin: Boolean(u.isPrimaryAdmin),
    photoURL: u.photoURL,
    createdAtMs: u.createdAtMs,
    updatedAtMs: u.updatedAtMs,
  };
}

function sanitizeSiteConfig(raw: Record<string, unknown>, prev: Record<string, unknown>) {
  const allowedThemes = new Set(['emerald', 'sapphire', 'gold', 'crimson']);
  const theme =
    typeof raw.accentTheme === 'string' && allowedThemes.has(raw.accentTheme)
      ? raw.accentTheme
      : String(prev.accentTheme || 'emerald');

  const strField = (k: string, max = 300) =>
    typeof raw[k] === 'string' ? cleanStr(raw[k], max) : cleanStr(prev[k], max);

  const rawStats = Array.isArray(raw.heroStats) ? raw.heroStats : [];
  const heroStats = rawStats.slice(0, 6).map((item) => {
    const m = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return { value: cleanStr(m.value, 50), label: cleanStr(m.label, 80) };
  });

  const rawServices = Array.isArray(raw.services) ? raw.services : [];
  const services = rawServices.slice(0, 16).map((item, idx) => {
    const m = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return {
      num: cleanStr(m.num, 12) || String(idx + 1).padStart(2, '0'),
      title: cleanStr(m.title, 120),
      body: cleanStr(m.body, 500),
    };
  });

  const rawHighlights = Array.isArray(raw.aboutHighlights) ? raw.aboutHighlights : [];
  const aboutHighlights = rawHighlights.slice(0, 6).map((item) => {
    const m = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return { title: cleanStr(m.title, 120), body: cleanStr(m.body, 360) };
  });

  const rawFaqs = Array.isArray(raw.faqs) ? raw.faqs : [];
  const faqs = rawFaqs.slice(0, 16).map((item) => {
    const m = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return { q: cleanStr(m.q, 240), a: cleanStr(m.a, 800) };
  });

  const cleanTeam = (val: unknown, fallback: unknown) => {
    const m = val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
    const f = fallback && typeof fallback === 'object' ? (fallback as Record<string, unknown>) : {};
    return {
      name: cleanStr(m.name, 100, cleanStr(f.name, 100, 'Leader')),
      role: cleanStr(m.role, 80, cleanStr(f.role, 80, 'Executive')),
      bio: cleanStr(m.bio, 600),
      imageUrl: sanitizeUrl(m.imageUrl, 350000, true),
    };
  };

  const rawPayments = Array.isArray(raw.paymentMethods) ? raw.paymentMethods : [];
  const paymentMethods = rawPayments.slice(0, 10).map((item, idx) => {
    const m = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return {
      id: cleanStr(m.id, 40) || `pm_${idx + 1}`,
      name: cleanStr(m.name, 60) || 'RedotPay',
      accountTitle: cleanStr(m.accountTitle, 120),
      accountUid: cleanStr(m.accountUid, 120),
      secondaryDetail: cleanStr(m.secondaryDetail, 160),
      instructions: cleanStr(m.instructions, 600),
      qrImageUrl: sanitizeUrl(m.qrImageUrl, 350000, true),
      currencyNote: cleanStr(m.currencyNote, 240),
    };
  });

  const rawSocial =
    raw.socialLinks && typeof raw.socialLinks === 'object'
      ? (raw.socialLinks as Record<string, unknown>)
      : {};
  const socialLinks = {
    facebook: sanitizeUrl(rawSocial.facebook, 300, false),
    instagram: sanitizeUrl(rawSocial.instagram, 300, false),
    youtube: sanitizeUrl(rawSocial.youtube, 300, false),
    google: sanitizeUrl(rawSocial.google, 300, false),
    github: sanitizeUrl(rawSocial.github, 300, false),
    linkedin: sanitizeUrl(rawSocial.linkedin, 300, false),
  };

  const timerMinutes = Math.min(
    120,
    Math.max(1, Math.floor(Number(raw.timerMinutes) || Number(prev.timerMinutes) || 10))
  );

  return {
    accentTheme: theme,
    brandName: strField('brandName', 80) || 'Dark Mart',
    tagline: strField('tagline', 160),
    logoImageUrl: sanitizeUrl(raw.logoImageUrl, 350000, true),
    navHome: strField('navHome', 40) || 'Home',
    navCards: strField('navCards', 40) || 'Cards',
    navBlog: strField('navBlog', 40) || 'Blog',
    navContact: strField('navContact', 40) || 'Contact Us',
    navSignIn: strField('navSignIn', 40) || 'Sign In',
    navSignUp: strField('navSignUp', 40) || 'Sign Up',
    navAddFunds: strField('navAddFunds', 40) || 'Add Funds',
    navDashboard: strField('navDashboard', 40) || 'Dashboard',
    heroEyebrow: strField('heroEyebrow', 140),
    heroHeadline: strField('heroHeadline', 220) || 'Global Virtual Cards',
    heroSubtitle: strField('heroSubtitle', 600),
    heroPrimaryCta: strField('heroPrimaryCta', 80) || 'Browse Virtual Cards',
    heroSecondaryCta: strField('heroSecondaryCta', 80) || 'Add Funds',
    heroImageUrl: sanitizeUrl(raw.heroImageUrl, 450000, true),
    heroCardLabel: strField('heroCardLabel', 140),
    heroCardSublabel: strField('heroCardSublabel', 180),
    showHeroStats: Boolean(raw.showHeroStats),
    heroStats,
    defaultTaxFee: 0,
    exchangeRateNote: strField('exchangeRateNote', 300),
    featuredKicker: strField('featuredKicker', 100),
    featuredHeading: strField('featuredHeading', 160),
    featuredSubtitle: strField('featuredSubtitle', 400),
    viewAllCardsLabel: strField('viewAllCardsLabel', 60) || 'View All Cards',
    cardsPageKicker: strField('cardsPageKicker', 100),
    cardsPageHeading: strField('cardsPageHeading', 160),
    cardsPageSubtitle: strField('cardsPageSubtitle', 400),
    emptyCardsText: strField('emptyCardsText', 300),
    buyNowLabel: strField('buyNowLabel', 50) || 'Buy Now',
    outOfStockLabel: strField('outOfStockLabel', 50) || 'Out of Stock',
    balanceLabel: strField('balanceLabel', 40) || 'Balance',
    priceLabel: strField('priceLabel', 40) || 'Price',
    availableLabel: strField('availableLabel', 40) || 'available',
    totalLabel: strField('totalLabel', 40) || 'Total',
    servicesKicker: strField('servicesKicker', 100),
    servicesHeading: strField('servicesHeading', 160),
    servicesSubtitle: strField('servicesSubtitle', 400),
    services,
    aboutKicker: strField('aboutKicker', 100),
    aboutTitle: strField('aboutTitle', 160),
    aboutBody: strField('aboutBody', 3000),
    aboutImageUrl: sanitizeUrl(raw.aboutImageUrl, 450000, true),
    aboutCtaLabel: strField('aboutCtaLabel', 80),
    aboutHighlights,
    showTeamSection: raw.showTeamSection !== false,
    teamKicker: strField('teamKicker', 100),
    teamHeading: strField('teamHeading', 160),
    teamSubtitle: strField('teamSubtitle', 400),
    teamFounder: cleanTeam(raw.teamFounder, prev.teamFounder),
    teamDirector: cleanTeam(raw.teamDirector, prev.teamDirector),
    reviewsKicker: strField('reviewsKicker', 100),
    reviewsHeading: strField('reviewsHeading', 160),
    blogKicker: strField('blogKicker', 100),
    blogHeading: strField('blogHeading', 160),
    readAllStoriesLabel: strField('readAllStoriesLabel', 60) || 'Read All Stories',
    blogPageSubtitle: strField('blogPageSubtitle', 400),
    contactKicker: strField('contactKicker', 100),
    contactHeading: strField('contactHeading', 160),
    contactSubtitle: strField('contactSubtitle', 400),
    contactPhoneLabel: strField('contactPhoneLabel', 80) || 'Phone',
    contactPhone: strField('contactPhone', 80),
    contactEmailLabel: strField('contactEmailLabel', 80) || 'Email',
    contactEmail: strField('contactEmail', 160),
    contactTicketTitle: strField('contactTicketTitle', 120),
    contactTicketNote: strField('contactTicketNote', 400),
    contactFormHeading: strField('contactFormHeading', 120),
    contactFormSubtitle: strField('contactFormSubtitle', 300),
    faqs,
    addFundsKicker: strField('addFundsKicker', 100),
    addFundsHeading: strField('addFundsHeading', 160),
    step1Label: strField('step1Label', 80),
    step2Label: strField('step2Label', 80),
    step2Heading: strField('step2Heading', 120),
    step2Subtitle: strField('step2Subtitle', 400),
    submitProofButton: strField('submitProofButton', 80),
    timerMinutes,
    signInTitle: strField('signInTitle', 80) || 'Sign In',
    signInSubtitle: strField('signInSubtitle', 300),
    signUpTitle: strField('signUpTitle', 80) || 'Create Account',
    signUpSubtitle: strField('signUpSubtitle', 300),
    authFooterNote: strField('authFooterNote', 300),
    footerExploreHeading: strField('footerExploreHeading', 60) || 'Explore',
    footerAccountHeading: strField('footerAccountHeading', 60) || 'Account',
    footerContactHeading: strField('footerContactHeading', 60) || 'Direct Desk',
    footerPaymentLabel: strField('footerPaymentLabel', 80),
    footerPaymentValue: strField('footerPaymentValue', 80),
    footerDescription: strField('footerDescription', 500),
    footerLegalNote: strField('footerLegalNote', 500),
    copyrightText: strField('copyrightText', 200),
    paymentMethods:
      paymentMethods.length > 0
        ? paymentMethods
        : (createDefaultSiteConfig().paymentMethods as unknown[]),
    socialLinks,
  };
}

// ==================== AUTH MIDDLEWARE ====================

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const user = store.users.find((u) => u.uid === payload.uid);
  if (!user) {
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }

  const expectedPv = user.isPrimaryAdmin
    ? store.adminPasswordVersion || 1
    : user.passwordVersion || 1;
  if (payload.pv !== expectedPv) {
    res.status(401).json({ error: 'Credentials changed. Please sign in again.' });
    return;
  }

  req.auth = {
    uid: user.uid,
    email: user.email,
    isAdmin: Boolean(user.isAdmin || user.isPrimaryAdmin),
    isPrimaryAdmin: Boolean(user.isPrimaryAdmin),
    jti: payload.jti,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.auth?.isAdmin) {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

// ==================== EXPRESS APP ====================

async function bootstrap() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  // Basic security headers (iframe-compatible: no X-Frame-Options!)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ---------- PUBLIC STORE ----------
  app.get('/api/public/store', (_req, res) => {
    res.json({
      siteConfig: store.siteConfig,
      products: store.cardProducts.filter((p) => p.isActive),
      blogs: store.blogs.filter((b) => b.published),
      reviews: store.reviews.filter((r) => r.isActive),
    });
  });

  // ---------- AUTH ROUTES ----------
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      adminSetupRequired: isAdminSetupRequired(),
      adminEmail: activeAdminEmail(),
      envManaged: envAdminPassword().length > 0,
    });
  });

  // One-time atomic first-run Admin password claim (locked once claimed or when ADMIN_PASSWORD env var is set)
  app.post('/api/auth/admin-setup', authRateLimit, (req, res) => {
    if (!isAdminSetupRequired()) {
      res.status(409).json({
        error: 'Admin password is already configured. Please sign in normally.',
      });
      return;
    }
    const email = cleanStr(req.body?.email, 160).toLowerCase() || activeAdminEmail();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const fullName = cleanStr(req.body?.fullName, 100) || 'Dark Mart Admin';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (email !== activeAdminEmail()) {
      res.status(400).json({
        error: `Admin setup is locked to ${activeAdminEmail()}.`,
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be between 6 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.adminEmail = email;
    store.adminSalt = salt;
    store.adminHash = hash;
    store.adminClaimed = true;
    store.adminPasswordVersion = (store.adminPasswordVersion || 1) + 1;

    const adminUser = ensureAdminProfile(email);
    adminUser.fullName = fullName;
    adminUser.passwordSalt = salt;
    adminUser.passwordHash = hash;
    adminUser.passwordVersion = store.adminPasswordVersion;
    adminUser.updatedAtMs = Date.now();
    saveStore(store);

    const token = signToken({
      uid: adminUser.uid,
      email: adminUser.email,
      isAdmin: true,
      isPrimaryAdmin: true,
      pv: store.adminPasswordVersion,
    });

    res.status(201).json({
      token,
      user: publicUser(adminUser),
      isAdmin: true,
    });
  });

  app.post('/api/auth/register', authRateLimit, (req, res) => {
    const fullName = cleanStr(req.body?.fullName, 100);
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const country = cleanStr(req.body?.country, 80) || 'Germany';

    if (!fullName) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (email === activeAdminEmail()) {
      res.status(409).json({
        error: isAdminSetupRequired()
          ? 'This is the reserved Admin email. Switch to Sign In to complete first-time Admin password setup.'
          : 'This email address is already registered. Please sign in instead.',
      });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const now = Date.now();
    const user: StoredUser = {
      uid: genId('usr'),
      fullName,
      email,
      country,
      balance: 0,
      totalSpent: 0,
      totalDeposited: 0,
      ordersCount: 0,
      status: 'active',
      isAdmin: false,
      isPrimaryAdmin: false,
      photoURL: '',
      passwordSalt: salt,
      passwordHash: hash,
      passwordVersion: 1,
      createdAtMs: now,
      updatedAtMs: now,
    };

    store.users.unshift(user);
    saveStore(store);

    const token = signToken({
      uid: user.uid,
      email: user.email,
      isAdmin: false,
      isPrimaryAdmin: false,
      pv: 1,
    });

    res.status(201).json({
      token,
      user: publicUser(user),
      isAdmin: false,
    });
  });

  app.post('/api/auth/login', authRateLimit, (req, res) => {
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter a valid email address and password.' });
      return;
    }

    // Check primary admin first (env var overrides claimed hash)
    if (email === activeAdminEmail()) {
      const envPass = envAdminPassword();
      if (envPass.length > 0) {
        if (!constantTimeStringEqual(password, envPass)) {
          res.status(401).json({ error: 'Incorrect password for this account.' });
          return;
        }
        const adminUser = ensureAdminProfile(email);
        const token = signToken({
          uid: adminUser.uid,
          email: adminUser.email,
          isAdmin: true,
          isPrimaryAdmin: true,
          pv: store.adminPasswordVersion || 1,
        });
        res.json({ token, user: publicUser(adminUser), isAdmin: true });
        return;
      }

      if (!store.adminClaimed || !store.adminHash) {
        res.status(409).json({
          code: 'ADMIN_SETUP_REQUIRED',
          error: 'First-time setup required: set your Admin password below to unlock the Admin Panel.',
        });
        return;
      }

      if (!verifyPassword(password, store.adminSalt, store.adminHash)) {
        res.status(401).json({ error: 'Incorrect password for this account.' });
        return;
      }

      const adminUser = ensureAdminProfile(email);
      const token = signToken({
        uid: adminUser.uid,
        email: adminUser.email,
        isAdmin: true,
        isPrimaryAdmin: true,
        pv: store.adminPasswordVersion || 1,
      });
      res.json({ token, user: publicUser(adminUser), isAdmin: true });
      return;
    }

    // Standard / delegated admin accounts
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      res.status(404).json({
        error: 'Email address not found. This email is not registered — please check your email or Sign Up first.',
      });
      return;
    }

    if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password for this account.' });
      return;
    }

    if (user.status === 'blocked') {
      res.status(403).json({ error: 'This account is currently suspended. Contact support.' });
      return;
    }

    const token = signToken({
      uid: user.uid,
      email: user.email,
      isAdmin: Boolean(user.isAdmin || user.isPrimaryAdmin),
      isPrimaryAdmin: Boolean(user.isPrimaryAdmin),
      pv: user.passwordVersion || 1,
    });

    res.json({
      token,
      user: publicUser(user),
      isAdmin: Boolean(user.isAdmin || user.isPrimaryAdmin),
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.auth?.jti) {
      revokedTokens.add(req.auth.jti);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({
      user: publicUser(user),
      isAdmin: Boolean(user.isAdmin || user.isPrimaryAdmin),
    });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters long.' });
      return;
    }

    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (user.isPrimaryAdmin) {
      if (envAdminPassword().length > 0) {
        res.status(400).json({
          error: 'Admin password is managed by the ADMIN_PASSWORD secret in Settings → Secrets.',
        });
        return;
      }
      if (!verifyPassword(currentPassword, store.adminSalt, store.adminHash)) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
      const { salt, hash } = hashPassword(newPassword);
      store.adminSalt = salt;
      store.adminHash = hash;
      store.adminPasswordVersion = (store.adminPasswordVersion || 1) + 1;
      user.passwordSalt = salt;
      user.passwordHash = hash;
      user.passwordVersion = store.adminPasswordVersion;
      user.updatedAtMs = Date.now();
      saveStore(store);
      const token = signToken({
        uid: user.uid,
        email: user.email,
        isAdmin: true,
        isPrimaryAdmin: true,
        pv: store.adminPasswordVersion,
      });
      res.json({ ok: true, token });
      return;
    }

    if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.passwordVersion = (user.passwordVersion || 1) + 1;
    user.updatedAtMs = Date.now();
    saveStore(store);
    const token = signToken({
      uid: user.uid,
      email: user.email,
      isAdmin: Boolean(user.isAdmin),
      isPrimaryAdmin: false,
      pv: user.passwordVersion,
    });
    res.json({ ok: true, token });
  });

  // ---------- USER ROUTES ----------
  app.patch('/api/user/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ error: 'Account is suspended.' });
      return;
    }
    const fullName = cleanStr(req.body?.fullName, 100);
    const country = cleanStr(req.body?.country, 80);
    if (fullName) user.fullName = fullName;
    if (typeof req.body?.country === 'string') user.country = country;
    user.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ user: publicUser(user) });
  });

  app.get('/api/user/orders', requireAuth, (req: AuthedRequest, res) => {
    const list = store.orders
      .filter((o) => o.userId === req.auth!.uid)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    res.json({ orders: list });
  });

  app.get('/api/user/orders/secret/:stockId', requireAuth, (req: AuthedRequest, res) => {
    const stockId = cleanStr(req.params.stockId, 128);
    const slot = store.cardStock.find((s) => s.id === stockId);
    if (!slot) {
      res.status(404).json({ error: 'Card voucher not found.' });
      return;
    }
    const allowed =
      req.auth!.isAdmin || (slot.status === 'sold' && slot.soldToUid === req.auth!.uid);
    if (!allowed) {
      res.status(403).json({ error: 'You do not have permission to view this voucher.' });
      return;
    }
    res.json({ secret: slot.secret });
  });

  app.post('/api/user/purchase', requireAuth, (req: AuthedRequest, res) => {
    const productId = cleanStr(req.body?.productId, 128);
    const qty = Math.floor(Number(req.body?.quantity));
    if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 10) {
      res.status(400).json({ error: 'Quantity must be between 1 and 10 per order.' });
      return;
    }

    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ error: 'Your account is suspended and cannot make purchases.' });
      return;
    }

    const product = store.cardProducts.find((p) => p.id === productId);
    if (!product || !product.isActive) {
      res.status(404).json({ error: 'This virtual card is currently unavailable.' });
      return;
    }
    if (product.availablePieces < qty) {
      res.status(400).json({ error: `Only ${product.availablePieces} piece(s) left in stock.` });
      return;
    }

    // Exact card price only — zero extra fee!
    const unitPrice = roundMoney(product.price);
    const totalPaid = roundMoney(unitPrice * qty);

    if (user.balance + 0.0001 < totalPaid) {
      res.status(402).json({
        code: 'INSUFFICIENT_FUNDS',
        error: 'Insufficient wallet balance. Please add funds first.',
        totalDue: totalPaid,
        currentBalance: user.balance,
      });
      return;
    }

    const availableSlots = store.cardStock.filter(
      (s) => s.productId === product.id && s.status === 'available'
    );
    if (availableSlots.length < qty) {
      res.status(400).json({
        error:
          availableSlots.length === 0
            ? 'No pre-loaded card vouchers are currently ready in the vault for this card. Please contact support.'
            : `Only ${availableSlots.length} card voucher(s) ready in the vault right now.`,
      });
      return;
    }

    const now = Date.now();
    const orderId = genId('ord');
    const claimed = availableSlots.slice(0, qty);

    user.balance = Math.max(0, roundMoney(user.balance - totalPaid));
    user.totalSpent = roundMoney(user.totalSpent + totalPaid);
    user.ordersCount += 1;
    user.updatedAtMs = now;

    product.availablePieces = Math.max(0, product.availablePieces - qty);
    product.updatedAtMs = now;

    for (const s of claimed) {
      s.status = 'sold';
      s.soldToUid = user.uid;
      s.orderId = orderId;
      s.updatedAtMs = now;
    }

    const order: StoredOrder = {
      id: orderId,
      userId: user.uid,
      userEmail: user.email,
      userName: user.fullName,
      productId: product.id,
      productTitle: product.title,
      category: product.category,
      quantity: qty,
      unitBalance: product.cardBalance,
      unitPrice,
      unitTax: 0,
      totalPaid,
      stockIds: claimed.map((c) => c.id),
      status: 'delivered',
      createdAtMs: now,
      updatedAtMs: now,
    };

    store.orders.unshift(order);
    saveStore(store);

    res.status(201).json({ order, user: publicUser(user) });
  });

  app.get('/api/user/deposits', requireAuth, (req: AuthedRequest, res) => {
    const list = store.deposits
      .filter((d) => d.userId === req.auth!.uid)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    res.json({ deposits: list });
  });

  app.post('/api/user/deposits', requireAuth, (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ error: 'Account is suspended.' });
      return;
    }
    const method = cleanStr(req.body?.method, 60) || 'RedotPay';
    const amount = roundMoney(Number(req.body?.amount));
    const transactionRef = cleanStr(req.body?.transactionRef, 120);
    const proofFileName = cleanStr(req.body?.proofFileName, 160) || 'receipt.jpg';
    const imageData = sanitizeUrl(req.body?.imageData, 1500000, true);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      res.status(400).json({ error: 'Please enter a valid deposit amount (USD).' });
      return;
    }
    if (!imageData) {
      res.status(400).json({ error: 'Please upload a valid PNG/JPG/WEBP payment screenshot.' });
      return;
    }

    const now = Date.now();
    const timerMins = Math.max(1, Math.min(120, Number(store.siteConfig.timerMinutes) || 10));
    const id = genId('dep');
    const dep: StoredDeposit = {
      id,
      userId: user.uid,
      userName: user.fullName,
      userEmail: user.email,
      method,
      amount,
      approvedAmount: 0,
      transactionRef,
      hasProof: true,
      proofFileName,
      status: 'pending',
      adminNote: '',
      timerExpiresAtMs: now + timerMins * 60 * 1000,
      createdAtMs: now,
      updatedAtMs: now,
    };

    store.deposits.unshift(dep);
    store.depositProofs[id] = { userId: user.uid, imageData, createdAtMs: now };
    saveStore(store);

    res.status(201).json({ deposit: dep });
  });

  app.post('/api/user/contact', requireAuth, (req: AuthedRequest, res) => {
    const user = store.users.find((u) => u.uid === req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const name = cleanStr(req.body?.name, 100) || user.fullName;
    const email = cleanStr(req.body?.email, 160) || user.email;
    const subject = cleanStr(req.body?.subject, 160);
    const message = cleanStr(req.body?.message, 3000);

    if (!subject || !message) {
      res.status(400).json({ error: 'Please enter both subject and message.' });
      return;
    }

    const now = Date.now();
    const msg: StoredMessage = {
      id: genId('msg'),
      userId: user.uid,
      name,
      email,
      subject,
      message,
      status: 'new',
      createdAtMs: now,
      updatedAtMs: now,
    };
    store.messages.unshift(msg);
    saveStore(store);
    res.status(201).json({ message: msg });
  });

  // ---------- ADMIN ROUTES ----------
  app.get('/api/admin/overview', requireAuth, requireAdmin, (_req, res) => {
    res.json({
      adminEmail: activeAdminEmail(),
      envManaged: envAdminPassword().length > 0,
      users: store.users.map(publicUser),
      deposits: [...store.deposits].sort((a, b) => b.createdAtMs - a.createdAtMs),
      orders: [...store.orders].sort((a, b) => b.createdAtMs - a.createdAtMs),
      products: store.cardProducts,
      blogs: store.blogs,
      reviews: store.reviews,
      messages: [...store.messages].sort((a, b) => b.createdAtMs - a.createdAtMs),
      siteConfig: store.siteConfig,
    });
  });

  app.get('/api/admin/deposits/:id/proof', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const proof = store.depositProofs[id];
    if (!proof) {
      res.status(404).json({ error: 'No screenshot found for this deposit.' });
      return;
    }
    res.json({ imageData: proof.imageData });
  });

  app.post('/api/admin/deposits/:id/review', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const decision = req.body?.decision === 'approved' ? 'approved' : req.body?.decision === 'rejected' ? 'rejected' : null;
    if (!decision) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }
    const dep = store.deposits.find((d) => d.id === id);
    if (!dep) {
      res.status(404).json({ error: 'Deposit request not found.' });
      return;
    }
    if (dep.status === 'approved' && decision === 'approved') {
      res.status(409).json({ error: 'This deposit was already approved.' });
      return;
    }
    const credit = Math.max(0, roundMoney(Number(req.body?.creditAmount ?? dep.amount)));
    const adminNote = cleanStr(req.body?.adminNote, 300);
    const now = Date.now();

    if (decision === 'approved') {
      if (!Number.isFinite(credit) || credit <= 0) {
        res.status(400).json({ error: 'Enter a valid USD credit amount.' });
        return;
      }
      const user = store.users.find((u) => u.uid === dep.userId);
      if (!user) {
        res.status(404).json({ error: 'Customer account not found.' });
        return;
      }
      user.balance = roundMoney(user.balance + credit);
      user.totalDeposited = roundMoney(user.totalDeposited + credit);
      user.updatedAtMs = now;
      dep.approvedAmount = credit;
    } else {
      dep.approvedAmount = 0;
    }

    dep.status = decision;
    dep.adminNote = adminNote;
    dep.updatedAtMs = now;
    saveStore(store);
    res.json({ deposit: dep });
  });

  app.patch('/api/admin/users/:uid/balance', requireAuth, requireAdmin, (req, res) => {
    const uid = cleanStr(req.params.uid, 128);
    const mode = req.body?.mode === 'set' ? 'set' : 'add';
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount)) {
      res.status(400).json({ error: 'Invalid balance amount.' });
      return;
    }
    const user = store.users.find((u) => u.uid === uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (mode === 'add') {
      user.balance = Math.max(0, roundMoney(user.balance + amount));
      if (amount > 0) user.totalDeposited = roundMoney(user.totalDeposited + amount);
    } else {
      user.balance = Math.max(0, roundMoney(amount));
    }
    user.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ user: publicUser(user) });
  });

  app.patch('/api/admin/users/:uid/status', requireAuth, requireAdmin, (req, res) => {
    const uid = cleanStr(req.params.uid, 128);
    const status = req.body?.status === 'blocked' ? 'blocked' : 'active';
    const user = store.users.find((u) => u.uid === uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.isPrimaryAdmin) {
      res.status(400).json({ error: 'Primary Admin cannot be blocked.' });
      return;
    }
    user.status = status;
    user.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ user: publicUser(user) });
  });

  app.patch('/api/admin/users/:uid/role', requireAuth, requireAdmin, (req, res) => {
    const uid = cleanStr(req.params.uid, 128);
    const grant = Boolean(req.body?.isAdmin);
    const user = store.users.find((u) => u.uid === uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.isPrimaryAdmin) {
      res.status(400).json({ error: 'Primary Admin role cannot be changed.' });
      return;
    }
    user.isAdmin = grant;
    user.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ user: publicUser(user) });
  });

  app.post('/api/admin/users/:uid/password', requireAuth, requireAdmin, (req, res) => {
    const uid = cleanStr(req.params.uid, 128);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const user = store.users.find((u) => u.uid === uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (user.isPrimaryAdmin) {
      res.status(400).json({ error: 'Use Admin Credentials inside Site Settings to update the primary admin password.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.passwordVersion = (user.passwordVersion || 1) + 1;
    user.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ ok: true });
  });

  // Cards CRUD
  app.post('/api/admin/cards', requireAuth, requireAdmin, (req, res) => {
    const title = cleanStr(req.body?.title, 120);
    const category = cleanStr(req.body?.category, 60);
    if (!title || !category) {
      res.status(400).json({ error: 'Title and category are required.' });
      return;
    }
    const cardBalance = Math.max(0.01, roundMoney(Number(req.body?.cardBalance) || 10));
    const price = Math.max(0.01, roundMoney(Number(req.body?.price) || cardBalance));
    const availablePieces = Math.max(0, Math.floor(Number(req.body?.availablePieces) || 0));
    const rawTheme = cleanStr(req.body?.styleTheme, 20);
    const styleTheme = (
      VALID_CARD_THEMES.has(rawTheme) ? rawTheme : 'obsidian'
    ) as StoredCardProduct['styleTheme'];
    const now = Date.now();

    const product: StoredCardProduct = {
      id: genId('card'),
      title,
      category,
      network: cleanStr(req.body?.network, 40) || category.toUpperCase().slice(0, 18),
      description: cleanStr(req.body?.description, 600),
      imageUrl: sanitizeUrl(req.body?.imageUrl, 450000, true),
      cardBalance,
      price,
      taxFee: 0,
      availablePieces,
      styleTheme,
      featured: Boolean(req.body?.featured),
      isActive: req.body?.isActive !== false,
      createdAtMs: now,
      updatedAtMs: now,
    };

    store.cardProducts.unshift(product);
    saveStore(store);
    res.status(201).json({ product });
  });

  app.put('/api/admin/cards/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const product = store.cardProducts.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Card product not found.' });
      return;
    }
    const title = cleanStr(req.body?.title, 120);
    const category = cleanStr(req.body?.category, 60);
    if (!title || !category) {
      res.status(400).json({ error: 'Title and category are required.' });
      return;
    }
    const rawTheme = cleanStr(req.body?.styleTheme, 20);
    product.title = title;
    product.category = category;
    product.network = cleanStr(req.body?.network, 40) || category.toUpperCase().slice(0, 18);
    product.description = cleanStr(req.body?.description, 600);
    product.imageUrl = sanitizeUrl(req.body?.imageUrl, 450000, true);
    product.cardBalance = Math.max(0.01, roundMoney(Number(req.body?.cardBalance) || product.cardBalance));
    product.price = Math.max(0.01, roundMoney(Number(req.body?.price) || product.price));
    product.taxFee = 0;
    product.availablePieces = Math.max(0, Math.floor(Number(req.body?.availablePieces) || 0));
    product.styleTheme = (
      VALID_CARD_THEMES.has(rawTheme) ? rawTheme : product.styleTheme
    ) as StoredCardProduct['styleTheme'];
    product.featured = Boolean(req.body?.featured);
    product.isActive = Boolean(req.body?.isActive);
    product.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/admin/cards/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    store.cardProducts = store.cardProducts.filter((p) => p.id !== id);
    store.cardStock = store.cardStock.filter((s) => !(s.productId === id && s.status === 'available'));
    saveStore(store);
    res.json({ ok: true });
  });

  // Secret Card Vault Stock
  app.get('/api/admin/cards/:id/stock', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const slots = store.cardStock
      .filter((s) => s.productId === id)
      .map((s) => ({
        id: s.id,
        productId: s.productId,
        label: s.label,
        status: s.status,
        soldToUid: s.soldToUid,
        orderId: s.orderId,
        createdAtMs: s.createdAtMs,
        updatedAtMs: s.updatedAtMs,
      }))
      .sort((a, b) => (a.status === b.status ? 0 : a.status === 'available' ? -1 : 1));
    res.json({ slots });
  });

  app.post('/api/admin/cards/:id/stock', requireAuth, requireAdmin, (req, res) => {
    const productId = cleanStr(req.params.id, 128);
    const product = store.cardProducts.find((p) => p.id === productId);
    if (!product) {
      res.status(404).json({ error: 'Card product not found.' });
      return;
    }
    const cardNumber = cleanStr(req.body?.cardNumber, 80);
    if (!cardNumber) {
      res.status(400).json({ error: 'Card number or voucher code is required.' });
      return;
    }
    const now = Date.now();
    const slot: StoredCardStock = {
      id: genId('stk'),
      productId,
      label: maskCard(cardNumber),
      status: 'available',
      soldToUid: '',
      orderId: '',
      secret: {
        cardNumber,
        expiry: cleanStr(req.body?.expiry, 20),
        cvv: cleanStr(req.body?.cvv, 16),
        holderName: cleanStr(req.body?.holderName, 100),
        pin: cleanStr(req.body?.pin, 40),
        billingAddress: cleanStr(req.body?.billingAddress, 240),
        notes: cleanStr(req.body?.notes, 500),
        updatedAtMs: now,
      },
      createdAtMs: now,
      updatedAtMs: now,
    };
    store.cardStock.unshift(slot);
    product.availablePieces += 1;
    product.updatedAtMs = now;
    saveStore(store);
    res.status(201).json({ slotId: slot.id });
  });

  app.delete('/api/admin/cards/:id/stock/:stockId', requireAuth, requireAdmin, (req, res) => {
    const productId = cleanStr(req.params.id, 128);
    const stockId = cleanStr(req.params.stockId, 128);
    const slot = store.cardStock.find((s) => s.id === stockId && s.productId === productId);
    if (!slot) {
      res.status(404).json({ error: 'Vault slot not found.' });
      return;
    }
    const wasAvailable = slot.status === 'available';
    store.cardStock = store.cardStock.filter((s) => s.id !== stockId);
    if (wasAvailable) {
      const prod = store.cardProducts.find((p) => p.id === productId);
      if (prod) {
        prod.availablePieces = Math.max(0, prod.availablePieces - 1);
        prod.updatedAtMs = Date.now();
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // Blogs CRUD
  app.post('/api/admin/blogs', requireAuth, requireAdmin, (req, res) => {
    const title = cleanStr(req.body?.title, 180);
    const excerpt = cleanStr(req.body?.excerpt, 400);
    const content = cleanStr(req.body?.content, 12000);
    if (!title || !excerpt || !content) {
      res.status(400).json({ error: 'Title, excerpt, and content are required.' });
      return;
    }
    const now = Date.now();
    const blog: StoredBlog = {
      id: genId('blog'),
      title,
      category: cleanStr(req.body?.category, 40) || 'Buyer Story',
      excerpt,
      content,
      coverImage: sanitizeUrl(req.body?.coverImage, 450000, true),
      author: cleanStr(req.body?.author, 80) || 'Verified Buyer',
      readTime: cleanStr(req.body?.readTime, 30) || '3 min read',
      publishedDate: cleanStr(req.body?.publishedDate, 40) || '2026',
      published: req.body?.published !== false,
      createdAtMs: now,
      updatedAtMs: now,
    };
    store.blogs.unshift(blog);
    saveStore(store);
    res.status(201).json({ blog });
  });

  app.put('/api/admin/blogs/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const blog = store.blogs.find((b) => b.id === id);
    if (!blog) {
      res.status(404).json({ error: 'Blog post not found.' });
      return;
    }
    blog.title = cleanStr(req.body?.title, 180) || blog.title;
    blog.category = cleanStr(req.body?.category, 40) || blog.category;
    blog.excerpt = cleanStr(req.body?.excerpt, 400);
    blog.content = cleanStr(req.body?.content, 12000);
    blog.coverImage = sanitizeUrl(req.body?.coverImage, 450000, true);
    blog.author = cleanStr(req.body?.author, 80) || blog.author;
    blog.readTime = cleanStr(req.body?.readTime, 30) || blog.readTime;
    blog.publishedDate = cleanStr(req.body?.publishedDate, 40) || blog.publishedDate;
    blog.published = Boolean(req.body?.published);
    blog.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ blog });
  });

  app.delete('/api/admin/blogs/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    store.blogs = store.blogs.filter((b) => b.id !== id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Reviews CRUD
  app.post('/api/admin/reviews', requireAuth, requireAdmin, (req, res) => {
    const clientName = cleanStr(req.body?.clientName, 80);
    const comment = cleanStr(req.body?.comment, 500);
    if (!clientName || !comment) {
      res.status(400).json({ error: 'Buyer name and comment are required.' });
      return;
    }
    const now = Date.now();
    const review: StoredReview = {
      id: genId('rev'),
      clientName,
      role: cleanStr(req.body?.role, 80) || 'Verified Buyer',
      country: cleanStr(req.body?.country, 60) || 'Germany',
      rating: Math.min(5, Math.max(1, Math.floor(Number(req.body?.rating) || 5))),
      comment,
      cardUsed: cleanStr(req.body?.cardUsed, 80),
      isActive: req.body?.isActive !== false,
      createdAtMs: now,
      updatedAtMs: now,
    };
    store.reviews.unshift(review);
    saveStore(store);
    res.status(201).json({ review });
  });

  app.put('/api/admin/reviews/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const rev = store.reviews.find((r) => r.id === id);
    if (!rev) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    rev.clientName = cleanStr(req.body?.clientName, 80) || rev.clientName;
    rev.role = cleanStr(req.body?.role, 80) || rev.role;
    rev.country = cleanStr(req.body?.country, 60) || rev.country;
    rev.rating = Math.min(5, Math.max(1, Math.floor(Number(req.body?.rating) || rev.rating)));
    rev.comment = cleanStr(req.body?.comment, 500);
    rev.cardUsed = cleanStr(req.body?.cardUsed, 80);
    rev.isActive = Boolean(req.body?.isActive);
    rev.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ review: rev });
  });

  app.delete('/api/admin/reviews/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    store.reviews = store.reviews.filter((r) => r.id !== id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Messages
  app.patch('/api/admin/messages/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    const msg = store.messages.find((m) => m.id === id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const status =
      req.body?.status === 'replied'
        ? 'replied'
        : req.body?.status === 'read'
          ? 'read'
          : 'new';
    msg.status = status;
    msg.updatedAtMs = Date.now();
    saveStore(store);
    res.json({ message: msg });
  });

  app.delete('/api/admin/messages/:id', requireAuth, requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 128);
    store.messages = store.messages.filter((m) => m.id !== id);
    saveStore(store);
    res.json({ ok: true });
  });

  // A-to-Z SiteConfig Save
  app.put('/api/admin/site-config', requireAuth, requireAdmin, (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid configuration payload.' });
      return;
    }
    store.siteConfig = sanitizeSiteConfig(req.body as Record<string, unknown>, store.siteConfig);
    saveStore(store);
    res.json({ siteConfig: store.siteConfig });
  });

  // Admin Login Email / Password update
  app.post('/api/admin/credentials', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    if (!req.auth?.isPrimaryAdmin) {
      res.status(403).json({ error: 'Only the Primary Admin can change primary login credentials.' });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newEmail = cleanStr(req.body?.newEmail, 160).toLowerCase();
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (envAdminPassword().length > 0) {
      res.status(400).json({
        error: 'Admin credentials are controlled by environment variables in Settings → Secrets.',
      });
      return;
    }
    if (!verifyPassword(currentPassword, store.adminSalt, store.adminHash)) {
      res.status(401).json({ error: 'Current admin password is incorrect.' });
      return;
    }
    if (newEmail && !isValidEmail(newEmail)) {
      res.status(400).json({ error: 'Please enter a valid new admin email address.' });
      return;
    }
    if (newPassword && (newPassword.length < 6 || newPassword.length > 128)) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    const adminUser = ensureAdminProfile(activeAdminEmail());
    if (newEmail) {
      store.adminEmail = newEmail;
      adminUser.email = newEmail;
    }
    if (newPassword) {
      const { salt, hash } = hashPassword(newPassword);
      store.adminSalt = salt;
      store.adminHash = hash;
      adminUser.passwordSalt = salt;
      adminUser.passwordHash = hash;
    }
    store.adminPasswordVersion = (store.adminPasswordVersion || 1) + 1;
    adminUser.passwordVersion = store.adminPasswordVersion;
    adminUser.updatedAtMs = Date.now();
    saveStore(store);

    const token = signToken({
      uid: adminUser.uid,
      email: adminUser.email,
      isAdmin: true,
      isPrimaryAdmin: true,
      pv: store.adminPasswordVersion,
    });

    res.json({ ok: true, token, adminEmail: store.adminEmail, user: publicUser(adminUser) });
  });

  // Restore default starter items (explicit button only)
  app.post('/api/admin/seed-defaults', requireAuth, requireAdmin, (_req, res) => {
    const now = Date.now();
    const { products, stock } = createStarterProducts(now);
    const existingProdIds = new Set(store.cardProducts.map((p) => p.id));
    for (const p of products) {
      if (!existingProdIds.has(p.id)) store.cardProducts.push(p);
    }
    const existingStockIds = new Set(store.cardStock.map((s) => s.id));
    for (const s of stock) {
      if (!existingStockIds.has(s.id)) store.cardStock.push(s);
    }
    const existingBlogIds = new Set(store.blogs.map((b) => b.id));
    for (const b of createStarterBlogs(now)) {
      if (!existingBlogIds.has(b.id)) store.blogs.push(b);
    }
    const existingRevIds = new Set(store.reviews.map((r) => r.id));
    for (const r of createStarterReviews(now)) {
      if (!existingRevIds.has(r.id)) store.reviews.push(r);
    }
    saveStore(store);
    res.json({ ok: true });
  });

  // Unknown API route JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // ---------- VITE MIDDLEWARE (DEV) / STATIC DIST (PROD) ----------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dark Mart server listening on http://0.0.0.0:${PORT}`);
  });
}

void bootstrap();
