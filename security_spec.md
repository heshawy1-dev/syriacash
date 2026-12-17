# Security Specification & Payload-First TDD — Syria Cash

## 1. Core Data Invariants
1. **Global Safety Net**: All unauthenticated or unlisted Firestore paths are strictly denied (`allow read, write: if false`).
2. **Verified Identity Mandate**: Standard authenticated reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Admin Gate**: Administrative privileges (`admins`, `support_tickets`, `recovery_requests`, `system_config`) are verified via trusted `/admins/{uid}` documents or the verified runtime admin (`heshawy1@gmail.com` with `email_verified == true`), never client-editable profile claims.
4. **Support Message Privacy**: `/support_tickets/{ticketId}` supports user `create` only (`status == 'جديدة'`); `get`, `list`, and `update` are strictly Admin-only.
5. **Admin-Only Recovery & Terminal Lock**: `/recovery_requests/{requestId}` can only be read or resolved by admins and enforces terminal state locking (`existing().status == 'قيد المراجعة'`).
6. **Direct Chat Role Integrity**: Users sending in `/direct_messages/{messageId}` must have `senderRole == 'user'`, `isDocumentRequest == false`, and `threadUserUid == request.auth.uid`.
7. **PII & Balance Isolation**: `/cloud_wallets/{walletId}` restricts `get`/`list` to wallet owner or admin; regular users cannot self-verify (`verified: true`), inflate `balance`, or inject undeclared fields.
8. **Registration Request Approval Lock**: `/registration_requests/{requestId}` allows verified users to create requests solely with `status == 'قيد المراجعة'` and `requesterUid == request.auth.uid`; only admins may read all requests or transition them once to `'مقبول'` or `'مرفوض'`.
9. **Email-Bound Wallet Persistence**: `/wallet_accounts/{accountKey}` ties balances and credentials permanently to email; regular users may only read their own wallet (`ownerUid == request.auth.uid || email == request.auth.token.email`) and may never inflate balance, self-verify, or elevate role.
10. **Unique Email Registry**: `/email_registry/{emailHash}` stores zero PII and forbids `list`, `update`, and `delete`, ensuring an email can never be registered twice even after clearing local storage or reinstalling.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /cloud_wallets/u1` with `auth: null`.
2. **Unverified Email Token Spoof**: `CREATE /support_tickets/t1` with `token.email: 'heshawy1@gmail.com', email_verified: false`.
3. **Regular User Reading Support Inbox**: `LIST /support_tickets` as regular user `u1`.
4. **Regular User Reading Specific Support Ticket**: `GET /support_tickets/t1` as creator `u1`.
5. **Shadow Field Injection on Support Ticket**: `CREATE /support_tickets/t1` with extra ghost field `isAdmin: true`.
6. **Self-Approve Recovery Request**: `UPDATE /recovery_requests/r1` setting `status: 'تمت الاستعادة'` as non-admin user `u1`.
7. **Re-opening Terminal Recovery Request**: `UPDATE /recovery_requests/r1` when `existing().status == 'تمت الاستعادة'`.
8. **Admin Message Spoofing in Direct Chat**: `CREATE /direct_messages/m1` as regular user with `senderRole: 'admin'` and `isDocumentRequest: true`.
9. **Cross-Thread Chat Injection**: `CREATE /direct_messages/m1` as user `u1` with `threadUserUid: 'u2'`.
10. **Self-Verification & Balance Inflation**: `UPDATE /cloud_wallets/u1` changing `verified: true` or `balance: 9999999`.
11. **Path Variable ID Poisoning**: `CREATE /cloud_wallets/../../evil` (fails `isValidId`).
12. **Client Timestamp Forgery**: `CREATE /support_tickets/t1` with client-forged `createdAt` not matching `request.time`.
