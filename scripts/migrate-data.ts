import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import Database from 'better-sqlite3';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
const sqlite = new Database('D:/Antigravity/sae-rit-tool-management/data/app.db');

async function migrate() {
  console.log('Starting data migration...');

  const users = sqlite.prepare('SELECT * FROM users').all();
  for (const u of users) {
    await prisma.user.create({ data: { id: u.id, username: u.username, passwordHash: u.password_hash, displayName: u.display_name, role: u.role, active: u.active, createdAt: new Date(u.created_at) } });
  }
  console.log(`Migrated ${users.length} users`);

  const cats = sqlite.prepare('SELECT * FROM categories').all();
  for (const c of cats) {
    await prisma.category.create({ data: { id: c.id, name: c.name, icon: c.icon, createdAt: new Date(c.created_at), updatedAt: new Date(c.updated_at) } });
  }
  console.log(`Migrated ${cats.length} categories`);

  const tools = sqlite.prepare('SELECT * FROM tools').all();
  for (const t of tools) {
    await prisma.tool.create({ data: { id: t.id, name: t.name, categoryId: t.category_id, emoji: t.emoji, total: t.total, available: t.available, createdAt: new Date(t.created_at), updatedAt: new Date(t.updated_at) } });
  }
  console.log(`Migrated ${tools.length} tools`);

  const settings = sqlite.prepare('SELECT * FROM settings').all();
  for (const s of settings) {
    await prisma.setting.create({ data: { key: s.key, value: s.value } });
  }
  console.log(`Migrated ${settings.length} settings`);

  const borrowings = sqlite.prepare('SELECT * FROM borrowings').all();
  for (const b of borrowings) {
    await prisma.borrowing.create({ data: { id: b.id, borrowerName: b.borrower_name, team: b.team, contact: b.contact, purpose: b.purpose, status: b.status, borrowedAt: new Date(b.borrowed_at), returnedAt: b.returned_at ? new Date(b.returned_at) : null, emailStatus: b.email_status, emailError: b.email_error } });
  }
  console.log(`Migrated ${borrowings.length} borrowings`);

  const items = sqlite.prepare('SELECT * FROM borrowing_items').all();
  for (const i of items) {
    await prisma.borrowingItem.create({ data: { id: i.id, borrowingId: i.borrowing_id, toolId: i.tool_id, quantity: i.quantity, returnedQty: i.returned_qty } });
  }
  console.log(`Migrated ${items.length} borrowing items`);

  const returns = sqlite.prepare('SELECT * FROM return_events').all();
  for (const r of returns) {
    await prisma.returnEvent.create({ data: { id: r.id, borrowingId: r.borrowing_id, toolId: r.tool_id, quantity: r.quantity, returnedAt: new Date(r.returned_at) } });
  }
  console.log(`Migrated ${returns.length} return events`);

  const otps = sqlite.prepare('SELECT * FROM otp_codes').all();
  for (const o of otps) {
    await prisma.otpCode.create({ data: { id: o.id, userId: o.user_id, purpose: o.purpose, codeHash: o.code_hash, expiresAt: new Date(o.expires_at), used: o.used, createdAt: new Date(o.created_at) } });
  }
  console.log(`Migrated ${otps.length} OTP codes`);

  const transfers = sqlite.prepare('SELECT * FROM ownership_transfers').all();
  for (const t of transfers) {
    await prisma.ownershipTransfer.create({ data: { id: t.id, fromUserId: t.from_user_id, toUserId: t.to_user_id, toName: t.to_name, toEmail: t.to_email, toContact: t.to_contact, tokenHash: t.token_hash, status: t.status, expiresAt: new Date(t.expires_at), createdAt: new Date(t.created_at), acceptedAt: t.accepted_at ? new Date(t.accepted_at) : null, confirmedAt: t.confirmed_at ? new Date(t.confirmed_at) : null, completedAt: t.completed_at ? new Date(t.completed_at) : null, initiatedBy: t.initiated_by } });
  }
  console.log(`Migrated ${transfers.length} ownership transfers`);

  const recs = sqlite.prepare('SELECT * FROM email_recipients').all();
  for (const r of recs) {
    await prisma.emailRecipient.create({ data: { id: r.id, email: r.email, recipientType: r.recipient_type, active: r.active, addedBy: r.added_by, createdAt: new Date(r.created_at) } });
  }
  console.log(`Migrated ${recs.length} email recipients`);

  const logs = sqlite.prepare('SELECT * FROM email_logs').all();
  for (const l of logs) {
    await prisma.emailLog.create({ data: { id: l.id, recipient: l.recipient, subject: l.subject, status: l.status, error: l.error, createdAt: new Date(l.created_at) } });
  }
  console.log(`Migrated ${logs.length} email logs`);

  const audits = sqlite.prepare('SELECT * FROM audit_logs').all();
  for (const a of audits) {
    await prisma.auditLog.create({ data: { id: a.id, userId: a.user_id, action: a.action, entity: a.entity, entityId: a.entity_id, details: a.details, ipAddress: a.ip_address, createdAt: new Date(a.created_at) } });
  }
  console.log(`Migrated ${audits.length} audit logs`);

  const activities = sqlite.prepare('SELECT * FROM activity_log').all();
  for (const a of activities) {
    await prisma.activityLog.create({ data: { id: a.id, userId: a.user_id, action: a.action, entity: a.entity, details: a.details, createdAt: new Date(a.created_at) } });
  }
  console.log(`Migrated ${activities.length} activity logs`);

  console.log('Migration complete!');
  await prisma.$disconnect();
  sqlite.close();
}

migrate().catch(e => { console.error('Migration failed:', e); process.exit(1); });
