import type {
  AdminOverviewPayload,
  AuthStatus,
  BlogPost,
  CardProduct,
  CardStockSecret,
  CardStockSlot,
  ClientReview,
  ContactMessage,
  DepositRequest,
  OrderRecord,
  SiteConfig,
  UserProfile,
} from '../types';

/**
 * In-memory Bearer token ONLY — intentionally never persisted to localStorage
 * or sessionStorage. Cleared immediately on sign-out or 401 expiry.
 */
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function clearAuthToken(): void {
  memoryAuthToken = null;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  totalDue?: number;
  currentBalance?: number;

  constructor(
    message: string,
    status: number,
    extra?: { code?: string; totalDue?: number; currentBalance?: number }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = extra?.code;
    this.totalDue = extra?.totalDue;
    this.currentBalance = extra?.currentBalance;
  }
}

async function request<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.auth && memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Unable to reach the Dark Mart server. Please try again.', 0);
  }

  let data: Record<string, unknown> = {};
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const msg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : `Request failed (${res.status}).`;
    throw new ApiError(msg, res.status, {
      code: typeof data.code === 'string' ? data.code : undefined,
      totalDue: typeof data.totalDue === 'number' ? data.totalDue : undefined,
      currentBalance: typeof data.currentBalance === 'number' ? data.currentBalance : undefined,
    });
  }

  return data as unknown as T;
}

// ==================== PUBLIC STORE ====================

export async function fetchPublicStore(): Promise<{
  siteConfig: Partial<SiteConfig>;
  products: CardProduct[];
  blogs: BlogPost[];
  reviews: ClientReview[];
}> {
  return request('/api/public/store');
}

// ==================== AUTH ====================

export async function fetchAuthStatus(): Promise<AuthStatus> {
  return request('/api/auth/status');
}

export async function claimAdminSetup(input: {
  email: string;
  password: string;
  fullName?: string;
}): Promise<{ token: string; user: UserProfile; isAdmin: boolean }> {
  const res = await request<{ token: string; user: UserProfile; isAdmin: boolean }>(
    '/api/auth/admin-setup',
    { method: 'POST', body: input }
  );
  setAuthToken(res.token);
  return res;
}

export async function registerAccount(input: {
  fullName: string;
  email: string;
  password: string;
  country?: string;
}): Promise<{ token: string; user: UserProfile; isAdmin: boolean }> {
  const res = await request<{ token: string; user: UserProfile; isAdmin: boolean }>(
    '/api/auth/register',
    { method: 'POST', body: input }
  );
  setAuthToken(res.token);
  return res;
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserProfile; isAdmin: boolean }> {
  const res = await request<{ token: string; user: UserProfile; isAdmin: boolean }>(
    '/api/auth/login',
    { method: 'POST', body: input }
  );
  setAuthToken(res.token);
  return res;
}

export async function logoutAccount(): Promise<void> {
  try {
    if (memoryAuthToken) {
      await request('/api/auth/logout', { method: 'POST', auth: true });
    }
  } finally {
    clearAuthToken();
  }
}

export async function fetchCurrentUser(): Promise<{ user: UserProfile; isAdmin: boolean }> {
  return request('/api/auth/me', { auth: true });
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token?: string }> {
  const res = await request<{ ok: boolean; token?: string }>('/api/auth/change-password', {
    method: 'POST',
    auth: true,
    body: { currentPassword, newPassword },
  });
  if (res.token) setAuthToken(res.token);
  return res;
}

// ==================== USER WALLET, ORDERS & DEPOSITS ====================

export async function updateOwnProfile(input: {
  fullName?: string;
  country?: string;
}): Promise<{ user: UserProfile }> {
  return request('/api/user/profile', { method: 'PATCH', auth: true, body: input });
}

export async function fetchUserOrders(): Promise<OrderRecord[]> {
  const res = await request<{ orders: OrderRecord[] }>('/api/user/orders', { auth: true });
  return res.orders || [];
}

export async function fetchCardSecret(stockId: string): Promise<CardStockSecret> {
  const res = await request<{ secret: CardStockSecret }>(
    `/api/user/orders/secret/${encodeURIComponent(stockId)}`,
    { auth: true }
  );
  return res.secret;
}

export async function purchaseCardOrder(
  productId: string,
  quantity: number
): Promise<{ order: OrderRecord; user: UserProfile }> {
  return request('/api/user/purchase', {
    method: 'POST',
    auth: true,
    body: { productId, quantity },
  });
}

export async function fetchUserDeposits(): Promise<DepositRequest[]> {
  const res = await request<{ deposits: DepositRequest[] }>('/api/user/deposits', { auth: true });
  return res.deposits || [];
}

export async function submitDepositProof(input: {
  method: string;
  amount: number;
  transactionRef?: string;
  proofFileName?: string;
  imageData: string;
}): Promise<DepositRequest> {
  const res = await request<{ deposit: DepositRequest }>('/api/user/deposits', {
    method: 'POST',
    auth: true,
    body: input,
  });
  return res.deposit;
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactMessage> {
  const res = await request<{ message: ContactMessage }>('/api/user/contact', {
    method: 'POST',
    auth: true,
    body: input,
  });
  return res.message;
}

// ==================== ADMIN API ====================

export async function fetchAdminOverview(): Promise<AdminOverviewPayload> {
  return request('/api/admin/overview', { auth: true });
}

export async function fetchDepositProofImage(depositId: string): Promise<string> {
  const res = await request<{ imageData: string }>(
    `/api/admin/deposits/${encodeURIComponent(depositId)}/proof`,
    { auth: true }
  );
  return res.imageData;
}

export async function reviewDepositRequest(
  depositId: string,
  decision: 'approved' | 'rejected',
  creditAmount?: number,
  adminNote?: string
): Promise<DepositRequest> {
  const res = await request<{ deposit: DepositRequest }>(
    `/api/admin/deposits/${encodeURIComponent(depositId)}/review`,
    {
      method: 'POST',
      auth: true,
      body: { decision, creditAmount, adminNote },
    }
  );
  return res.deposit;
}

export async function adminUpdateUserBalance(
  uid: string,
  mode: 'add' | 'set',
  amount: number
): Promise<UserProfile> {
  const res = await request<{ user: UserProfile }>(
    `/api/admin/users/${encodeURIComponent(uid)}/balance`,
    { method: 'PATCH', auth: true, body: { mode, amount } }
  );
  return res.user;
}

export async function adminUpdateUserStatus(
  uid: string,
  status: 'active' | 'blocked'
): Promise<UserProfile> {
  const res = await request<{ user: UserProfile }>(
    `/api/admin/users/${encodeURIComponent(uid)}/status`,
    { method: 'PATCH', auth: true, body: { status } }
  );
  return res.user;
}

export async function adminUpdateUserRole(uid: string, isAdmin: boolean): Promise<UserProfile> {
  const res = await request<{ user: UserProfile }>(
    `/api/admin/users/${encodeURIComponent(uid)}/role`,
    { method: 'PATCH', auth: true, body: { isAdmin } }
  );
  return res.user;
}

export async function adminResetUserPassword(uid: string, newPassword: string): Promise<void> {
  await request(`/api/admin/users/${encodeURIComponent(uid)}/password`, {
    method: 'POST',
    auth: true,
    body: { newPassword },
  });
}

// Cards CRUD
export async function adminCreateCard(
  payload: Omit<CardProduct, 'id' | 'taxFee' | 'createdAtMs' | 'updatedAtMs'>
): Promise<CardProduct> {
  const res = await request<{ product: CardProduct }>('/api/admin/cards', {
    method: 'POST',
    auth: true,
    body: payload,
  });
  return res.product;
}

export async function adminUpdateCard(
  id: string,
  payload: Omit<CardProduct, 'id' | 'taxFee' | 'createdAtMs' | 'updatedAtMs'>
): Promise<CardProduct> {
  const res = await request<{ product: CardProduct }>(
    `/api/admin/cards/${encodeURIComponent(id)}`,
    { method: 'PUT', auth: true, body: payload }
  );
  return res.product;
}

export async function adminDeleteCard(id: string): Promise<void> {
  await request(`/api/admin/cards/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
}

// Secret Vault Stock
export async function adminFetchCardStock(productId: string): Promise<CardStockSlot[]> {
  const res = await request<{ slots: CardStockSlot[] }>(
    `/api/admin/cards/${encodeURIComponent(productId)}/stock`,
    { auth: true }
  );
  return res.slots || [];
}

export async function adminAddCardStock(
  productId: string,
  secret: Omit<CardStockSecret, 'updatedAtMs'>
): Promise<string> {
  const res = await request<{ slotId: string }>(
    `/api/admin/cards/${encodeURIComponent(productId)}/stock`,
    { method: 'POST', auth: true, body: secret }
  );
  return res.slotId;
}

export async function adminDeleteCardStock(productId: string, stockId: string): Promise<void> {
  await request(
    `/api/admin/cards/${encodeURIComponent(productId)}/stock/${encodeURIComponent(stockId)}`,
    { method: 'DELETE', auth: true }
  );
}

// Blogs CRUD
export async function adminCreateBlog(
  payload: Omit<BlogPost, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<BlogPost> {
  const res = await request<{ blog: BlogPost }>('/api/admin/blogs', {
    method: 'POST',
    auth: true,
    body: payload,
  });
  return res.blog;
}

export async function adminUpdateBlog(
  id: string,
  payload: Omit<BlogPost, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<BlogPost> {
  const res = await request<{ blog: BlogPost }>(
    `/api/admin/blogs/${encodeURIComponent(id)}`,
    { method: 'PUT', auth: true, body: payload }
  );
  return res.blog;
}

export async function adminDeleteBlog(id: string): Promise<void> {
  await request(`/api/admin/blogs/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
}

// Reviews CRUD
export async function adminCreateReview(
  payload: Omit<ClientReview, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<ClientReview> {
  const res = await request<{ review: ClientReview }>('/api/admin/reviews', {
    method: 'POST',
    auth: true,
    body: payload,
  });
  return res.review;
}

export async function adminUpdateReview(
  id: string,
  payload: Omit<ClientReview, 'id' | 'createdAtMs' | 'updatedAtMs'>
): Promise<ClientReview> {
  const res = await request<{ review: ClientReview }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    { method: 'PUT', auth: true, body: payload }
  );
  return res.review;
}

export async function adminDeleteReview(id: string): Promise<void> {
  await request(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
}

// Support Inbox
export async function adminUpdateMessageStatus(
  id: string,
  status: 'new' | 'read' | 'replied'
): Promise<ContactMessage> {
  const res = await request<{ message: ContactMessage }>(
    `/api/admin/messages/${encodeURIComponent(id)}`,
    { method: 'PATCH', auth: true, body: { status } }
  );
  return res.message;
}

export async function adminDeleteMessage(id: string): Promise<void> {
  await request(`/api/admin/messages/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });
}

// Full A-to-Z Site Config
export async function adminSaveSiteConfig(config: SiteConfig): Promise<Partial<SiteConfig>> {
  const res = await request<{ siteConfig: Partial<SiteConfig> }>('/api/admin/site-config', {
    method: 'PUT',
    auth: true,
    body: config,
  });
  return res.siteConfig;
}

// Admin Login Credentials
export async function adminUpdateCredentials(input: {
  currentPassword: string;
  newEmail?: string;
  newPassword?: string;
}): Promise<{ ok: boolean; token?: string; adminEmail: string; user: UserProfile }> {
  const res = await request<{
    ok: boolean;
    token?: string;
    adminEmail: string;
    user: UserProfile;
  }>('/api/admin/credentials', {
    method: 'POST',
    auth: true,
    body: input,
  });
  if (res.token) setAuthToken(res.token);
  return res;
}

// Restore Missing Starters
export async function adminSeedDefaults(): Promise<void> {
  await request('/api/admin/seed-defaults', { method: 'POST', auth: true });
}
