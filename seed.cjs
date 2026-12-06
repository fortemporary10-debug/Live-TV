const bcrypt = require('bcryptjs');
const { prisma } = require('./db.cjs');

const SAMPLE_CATEGORIES = [
  { name: 'Hand tools', icon: '🔨' },
  { name: 'Measuring', icon: '📏' },
  { name: 'Power tools', icon: '⚙️' },
  { name: 'Safety', icon: '🦺' }
];

const SAMPLE_TOOLS = [
  {name:'Hammer',emoji:'🔨',cat:'Hand tools',total:18,available:18},
  {name:'Spanner set',emoji:'🔧',cat:'Hand tools',total:24,available:24},
  {name:'Screwdriver set',emoji:'🪛',cat:'Hand tools',total:20,available:20},
  {name:'Pliers',emoji:'🗜️',cat:'Hand tools',total:14,available:14},
  {name:'Allen key set',emoji:'🧰',cat:'Hand tools',total:16,available:16},
  {name:'Adjustable wrench',emoji:'🔩',cat:'Hand tools',total:10,available:10},
  {name:'Vernier caliper',emoji:'📏',cat:'Measuring',total:12,available:12},
  {name:'Measuring tape',emoji:'📐',cat:'Measuring',total:15,available:15},
  {name:'Micrometer',emoji:'📏',cat:'Measuring',total:8,available:8},
  {name:'Angle grinder',emoji:'⚙️',cat:'Power tools',total:8,available:8},
  {name:'Drill machine',emoji:'🔩',cat:'Power tools',total:10,available:10},
  {name:'Safety goggles',emoji:'🥽',cat:'Safety',total:31,available:31}
];

async function countOf(collection) {
  const result = await collection.aggregate((a) => ({ n: a.count() }));
  return result.n;
}

async function seed() {
  const catCount = await countOf(prisma.orm.public.Category);
  if (catCount === 0) {
    for (const c of SAMPLE_CATEGORIES) {
      await prisma.orm.public.Category.create({ name: c.name, icon: c.icon });
    }
    console.log('Seeded sample categories.');
  }

  const toolCount = await countOf(prisma.orm.public.Tool);
  if (toolCount === 0) {
    const cats = await prisma.orm.public.Category.all();
    const catMap = {};
    for (const c of cats) catMap[c.name] = c.id;
    for (const t of SAMPLE_TOOLS) {
      const cid = catMap[t.cat];
      if (!cid) throw new Error('Unknown category ' + t.cat);
      await prisma.orm.public.Tool.create({ name: t.name, categoryId: cid, emoji: t.emoji, total: t.total, available: t.available });
    }
    console.log('Seeded sample tools.');
  }

  const userCount = await countOf(prisma.orm.public.User);
  if (userCount === 0) {
    const username = process.env.ADMIN_USERNAME || 'saeadmin';
    const password = process.env.ADMIN_PASSWORD || 'RITtools2026';
    const hash = bcrypt.hashSync(password, 10);
    await prisma.orm.public.User.create({ username, passwordHash: hash, displayName: 'SAE Tools In-charge', role: 'owner' });
    console.log(`Seeded admin user: ${username}`);
  }

  const settingsCount = await countOf(prisma.orm.public.Setting);
  if (settingsCount === 0) {
    const defaults = [
      ['admin_display_name', 'SAE Tools In-charge'],
      ['contact_number', ''],
      ['email_address', 'fortemporary10@gmail.com'],
      ['whatsapp_number', ''],
      ['borrow_email_format', 'professional'],
      ['org_notification_email', '']
    ];
    for (const [k, v] of defaults) {
      await prisma.orm.public.Setting.create({ key: k, value: v });
    }
  }

  const recipientCount = await countOf(prisma.orm.public.EmailRecipient);
  if (recipientCount === 0) {
    const emailRow = await prisma.orm.public.Setting.first({ key: 'email_address' });
    if (emailRow && emailRow.value) {
      await prisma.orm.public.EmailRecipient.create({ email: String(emailRow.value).trim().toLowerCase(), recipientType: 'primary', active: 1 });
    }
  }
}

module.exports = { seed };
// Wrap seed in async for callers
module.exports.seedAsync = seed;
