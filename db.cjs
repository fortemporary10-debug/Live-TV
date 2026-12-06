const deps = require('./deps.cjs');

// The Prisma 8 client is built by the Composer service declaration
// (src/service.mts) and injected at boot (src/server.mts).
const prisma = () => deps.prisma;

const MIGRATION_SQL = `CREATE TABLE IF NOT EXISTS "users" ("id" SERIAL NOT NULL, "username" TEXT NOT NULL, "password_hash" TEXT NOT NULL, "display_name" TEXT, "role" TEXT NOT NULL DEFAULT 'admin', "active" INTEGER NOT NULL DEFAULT 1, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "users_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "categories" ("id" SERIAL NOT NULL, "name" TEXT NOT NULL, "icon" TEXT NOT NULL DEFAULT '📦', "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "categories_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "tools" ("id" SERIAL NOT NULL, "name" TEXT NOT NULL, "category_id" INTEGER NOT NULL, "emoji" TEXT, "total" INTEGER NOT NULL DEFAULT 0, "available" INTEGER NOT NULL DEFAULT 0, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "tools_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "borrowings" ("id" SERIAL NOT NULL, "borrower_name" TEXT NOT NULL, "team" TEXT NOT NULL, "contact" TEXT, "purpose" TEXT, "status" TEXT NOT NULL DEFAULT 'borrowed', "borrowed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "returned_at" TIMESTAMP(3), "email_status" TEXT DEFAULT 'pending', "email_error" TEXT, CONSTRAINT "borrowings_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "borrowing_items" ("id" SERIAL NOT NULL, "borrowing_id" INTEGER NOT NULL, "tool_id" INTEGER NOT NULL, "quantity" INTEGER NOT NULL, "returned_qty" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "borrowing_items_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "return_proofs" ("id" SERIAL NOT NULL, "borrowing_id" INTEGER NOT NULL, "tool_id" INTEGER NOT NULL, "photo_url" TEXT NOT NULL, "location" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "return_proofs_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "return_events" ("id" SERIAL NOT NULL, "borrowing_id" INTEGER NOT NULL, "tool_id" INTEGER NOT NULL, "quantity" INTEGER NOT NULL, "returned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "return_events_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "activity_log" ("id" SERIAL NOT NULL, "user_id" INTEGER, "action" TEXT NOT NULL, "entity" TEXT, "details" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "activity_log_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "settings" ("key" TEXT NOT NULL, "value" TEXT, CONSTRAINT "settings_pkey" PRIMARY KEY ("key"));
CREATE TABLE IF NOT EXISTS "otp_codes" ("id" SERIAL NOT NULL, "user_id" INTEGER NOT NULL, "purpose" TEXT NOT NULL, "code_hash" TEXT NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "used" INTEGER NOT NULL DEFAULT 0, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "otp_codes_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "ownership_transfers" ("id" SERIAL NOT NULL, "from_user_id" INTEGER, "to_user_id" INTEGER, "to_name" TEXT NOT NULL, "to_email" TEXT NOT NULL, "to_contact" TEXT, "token_hash" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending', "expires_at" TIMESTAMP(3) NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "accepted_at" TIMESTAMP(3), "confirmed_at" TIMESTAMP(3), "completed_at" TIMESTAMP(3), "initiated_by" INTEGER, CONSTRAINT "ownership_transfers_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "email_recipients" ("id" SERIAL NOT NULL, "email" TEXT NOT NULL, "recipient_type" TEXT NOT NULL DEFAULT 'additional', "active" INTEGER NOT NULL DEFAULT 1, "added_by" INTEGER, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "email_recipients_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "email_logs" ("id" SERIAL NOT NULL, "recipient" TEXT NOT NULL, "subject" TEXT NOT NULL, "status" TEXT NOT NULL, "error" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "email_logs_pkey" PRIMARY KEY ("id"));
CREATE TABLE IF NOT EXISTS "audit_logs" ("id" SERIAL NOT NULL, "user_id" INTEGER, "action" TEXT NOT NULL, "entity" TEXT, "entity_id" INTEGER, "details" TEXT, "ip_address" TEXT, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX IF NOT EXISTS "categories_name_key" ON "categories"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "borrowing_items_borrowing_id_tool_id_key" ON "borrowing_items"("borrowing_id", "tool_id");
CREATE UNIQUE INDEX IF NOT EXISTS "return_proofs_borrowing_id_tool_id_key" ON "return_proofs"("borrowing_id", "tool_id");
CREATE UNIQUE INDEX IF NOT EXISTS "email_recipients_email_key" ON "email_recipients"("email");`;

async function init() {
  const client = prisma();
  try {
    await client.query(client.raw.sql`SELECT 1 AS ok FROM "categories" LIMIT 1`.returnsRow({ ok: 'pg/int4@1' }).build());
  } catch (e) {
    console.log('Tables not found, running migration...');
    const statements = MIGRATION_SQL.split(';').map(s => s.trim()).filter(s => s.length > 0);
    for (const stmt of statements) {
      try {
        await client.execute(client.raw.sql([stmt]).affectedCount().build());
      } catch (err) {
        if (!err.message.includes('already exists') && !err.message.includes('duplicate')) {
          console.error('Migration statement failed:', err.message.substring(0, 100));
        }
      }
    }
    console.log('Migration SQL executed.');
  }
  console.log('Prisma Client initialized.');
}

async function disconnect() {
  const client = prisma();
  if (!client) return;
  if (typeof client.$disconnect === 'function') await client.$disconnect();
  else if (typeof client.close === 'function') await client.close();
}

module.exports = {
  get prisma() { return prisma(); },
  init,
  disconnect,
};
