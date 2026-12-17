import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

describe('Firestore Security Rules & Blueprint Invariants', () => {
  it('enforces global default deny and email_verified authentication', () => {
    assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
    assert.match(rules, /function isSignedIn\(\)\s*\{\s*return request\.auth != null;\s*\}/);
    assert.match(rules, /isSignedIn\(\) && request\.auth\.token\.email_verified == true/);
  });

  it('enforces strict Admin-only read/list privacy for support_tickets', () => {
    const supportBlock = rules.slice(rules.indexOf('match /support_tickets/{ticketId}'));
    assert.match(supportBlock, /allow get: if isValidId\(ticketId\) && isAdmin\(\);/);
    assert.match(supportBlock, /allow list: if isAdmin\(\);/);
    assert.match(supportBlock, /incoming\(\)\.status == 'جديدة'/);
  });

  it('enforces Admin-only approval and terminal state lock for recovery_requests', () => {
    const recoveryBlock = rules.slice(rules.indexOf('match /recovery_requests/{requestId}'));
    assert.match(recoveryBlock, /allow get: if isValidId\(requestId\) && isAdmin\(\);/);
    assert.match(recoveryBlock, /allow list: if isAdmin\(\);/);
    assert.match(recoveryBlock, /incoming\(\)\.status == 'قيد المراجعة'/);
    assert.match(recoveryBlock, /existing\(\)\.status == 'قيد المراجعة'/);
  });

  it('prevents users from spoofing admin role or document requests in direct_messages', () => {
    const chatBlock = rules.slice(rules.indexOf('match /direct_messages/{messageId}'));
    assert.match(chatBlock, /incoming\(\)\.senderRole == 'user'/);
    assert.match(chatBlock, /incoming\(\)\.isDocumentRequest == false/);
    assert.match(chatBlock, /allow update: if false;/);
  });

  it('prevents balance or verification tampering on cloud_wallets', () => {
    const walletBlock = rules.slice(rules.indexOf('match /cloud_wallets/{walletId}'));
    assert.match(walletBlock, /incoming\(\)\.verified == false/);
    assert.match(walletBlock, /incoming\(\)\.balance == 0/);
    assert.match(walletBlock, /incoming\(\)\.verified == existing\(\)\.verified/);
    assert.match(walletBlock, /incoming\(\)\.balance == existing\(\)\.balance/);
  });

  it('enforces Admin-only approval and terminal lock for registration_requests', () => {
    const regBlock = rules.slice(rules.indexOf('match /registration_requests/{requestId}'));
    assert.match(regBlock, /incoming\(\)\.requesterUid == request\.auth\.uid/);
    assert.match(regBlock, /incoming\(\)\.status == 'قيد المراجعة'/);
    assert.match(regBlock, /existing\(\)\.status == 'قيد المراجعة'/);
    assert.match(regBlock, /incoming\(\)\.status in \['مقبول', 'مرفوض'\]/);
    assert.match(regBlock, /allow delete: if false;/);
  });

  it('enforces email-bound wallet_accounts balance and role tamper protection', () => {
    const accBlock = rules.slice(rules.indexOf('match /wallet_accounts/{accountKey}'));
    assert.match(accBlock, /incoming\(\)\.role == 'user'/);
    assert.match(accBlock, /incoming\(\)\.verified == false/);
    assert.match(accBlock, /incoming\(\)\.balance == 0/);
    assert.match(accBlock, /incoming\(\)\.balance <= existing\(\)\.balance/);
    assert.match(accBlock, /allow delete: if false;/);
  });

  it('enforces zero-PII unique email_registry immutability and no listing', () => {
    const regBlock = rules.slice(rules.indexOf('match /email_registry/{emailHash}'));
    assert.match(regBlock, /allow get: if isValidId\(emailHash\) && isVerifiedUser\(\);/);
    assert.match(regBlock, /allow list: if false;/);
    assert.match(regBlock, /allow update: if false;/);
    assert.match(regBlock, /allow delete: if false;/);
  });

  it('enforces wallet_transactions immutability and incoming credit gate', () => {
    const txBlock = rules.slice(rules.indexOf('match /wallet_transactions/{txId}'));
    assert.match(txBlock, /\(incoming\(\)\.incoming == false \|\| isAdmin\(\)\)/);
    assert.match(txBlock, /allow update: if false;/);
    assert.match(txBlock, /allow delete: if false;/);
  });

  it('matches all 10 collections defined in firebase-blueprint.json', () => {
    const expectedCollections = [
      'admins',
      'cloud_wallets',
      'direct_messages',
      'support_tickets',
      'recovery_requests',
      'system_config',
      'registration_requests',
      'wallet_accounts',
      'email_registry',
      'wallet_transactions',
    ];
    const blueprintKeys = Object.keys(blueprint.firestore || {});
    for (const col of expectedCollections) {
      assert.ok(
        blueprintKeys.some((k) => k === col || k.startsWith(`/${col}/`)),
        `Missing ${col} in firebase-blueprint.json`
      );
      assert.ok(rules.includes(`match /${col}/`), `Missing match /${col}/ in firestore.rules`);
    }
  });
});
