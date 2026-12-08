# Dark Mart — Security Specification

## 1. Access Roles
- **Bootstrapped Super Admin**: Verified Firebase Auth account with email `darkmart804.uk@gmail.com` (`request.auth.token.email_verified == true`). Authenticated exclusively via Firebase Email/Password authentication — no credentials are ever hardcoded in source files.
- **Delegated Admins**: Verified users whose UID exists in `/admins/{uid}` (managed by Admin only).
- **Verified Customer**: Signed-in Firebase Auth user with `email_verified == true` and `/users/{uid}.status == 'active'`.
- **Public Visitor**: Unauthenticated user allowed to read only `/siteConfig/main`, active `/cardProducts` (`isActive == true`), published `/blogs` (`published == true`), and active `/reviews` (`isActive == true`).

## 2. Query-Planner Separation
Public vs. admin `get` and `list` clauses are declared as separate independent `allow` statements on `cardProducts`, `blogs`, `reviews`, and `siteConfig` so unauthenticated queries are cleanly validated without evaluating admin `exists()` lookups.

## 3. Data Isolation & Integrity
- **Wallets (`/users/{uid}`)**: Users can initialize only with `balance: 0`. Balance can never be incremented by the user — only decremented during an atomic order transaction or credited by an Admin after reviewing a manual RedotPay deposit proof.
- **Secret Card Vault (`/cardStock/{stockId}/secret/details`)**: Isolated in a subcollection readable only by an Admin or the verified buyer after the parent slot transitions atomically to `status == 'sold' && soldToUid == request.auth.uid`.
- **Deposit Proofs (`/depositProofs/{depositId}`)**: Separated from `/deposits` list queries with `allow list: if false` so receipt screenshots are fetched only on demand.
- **Catalog (`/cardProducts`)**: Free-text `category` (`1..60` chars) and optional custom `imageUrl` (`0..200000` chars) editable only by Admin.
- **Site Settings (`/siteConfig/main`)**: Complete A-to-Z editable configuration including theme accent, hero, stats, services, about, team, footer, RedotPay QR/UIDs, and social links, validated with strict key sets and bounds.
