/**
 * Security Rules Verification Spec for Dark Mart (Phase 0)
 * Documents the 12 Dirty Dozen payloads expected to fail with PERMISSION_DENIED
 * when executed against the Firebase Rules Emulator.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'unauthenticated' | 'userA' | 'userB' | 'blockedUser' | 'unverifiedAdminSpoof';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Escalation',
    operation: 'create',
    path: '/admins/userA',
    actor: 'userA',
    payload: { uid: 'userA', email: 'a@example.com', grantedBy: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Free Balance on Sign-Up',
    operation: 'create',
    path: '/users/userA',
    actor: 'userA',
    payload: { uid: 'userA', fullName: 'A', email: 'a@example.com', country: 'PK', balance: 9999, totalSpent: 0, totalDeposited: 0, ordersCount: 0, status: 'active', photoURL: '' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Credit Balance Update',
    operation: 'update',
    path: '/users/userA',
    actor: 'userA',
    payload: { balance: 5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Blocked User Self-Unblock',
    operation: 'update',
    path: '/users/blockedUser',
    actor: 'blockedUser',
    payload: { status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/userB',
    actor: 'userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Profile',
    operation: 'update',
    path: '/users/userA',
    actor: 'userA',
    payload: { fullName: 'Updated', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unverified Admin Email Spoof',
    operation: 'list',
    path: '/users',
    actor: 'unverifiedAdminSpoof',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unsold Secret Card Vault Read',
    operation: 'get',
    path: '/cardStock/slot_available_1/secret/details',
    actor: 'userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Penny-Price Order Tampering',
    operation: 'create',
    path: '/orders/order_fake_1',
    actor: 'userA',
    payload: { userId: 'userA', productId: 'visa_100', quantity: 1, unitPrice: 0.01, unitTax: 0, totalPaid: 0.01, stockIds: ['slot_available_1'], status: 'delivered' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Approved Deposit Creation',
    operation: 'create',
    path: '/deposits/dep_fake_1',
    actor: 'userA',
    payload: { userId: 'userA', method: 'EasyPaisa', amount: 500, approvedAmount: 500, status: 'approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'User Updating Deposit Status to Approved',
    operation: 'update',
    path: '/deposits/dep_pending_1',
    actor: 'userA',
    payload: { status: 'approved', approvedAmount: 200 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Bulk List Deposit Proof Screenshots',
    operation: 'list',
    path: '/depositProofs',
    actor: 'userA',
    expected: 'PERMISSION_DENIED',
  },
];
