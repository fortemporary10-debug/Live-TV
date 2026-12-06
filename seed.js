const bcrypt = require('bcryptjs');
const { prisma } = require('./db');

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

async function seed() {
  const catCount = await prisma.category.count();
  if (catCount === 0) {
    for (const c of SAMPLE_CATEGORIES) {
      await prisma.category.create({ data: { name: c.name, icon: c.icon } });
    }
    console.log('Seeded sample categories.');
  }

  const toolCount = await prisma.tool.count();
  if (toolCount === 0) {
    const cats = await prisma.category.findMany();
    const catMap = {};
    for (const c of cats) catMap[c.name] = c.id;
    for (const t of SAMPLE_TOOLS) {
      const cid = catMap[t.cat];
      if (!cid) throw new Error('Unknown category ' + t.cat);
      await prisma.tool.create({ data: { name: t.name, categoryId: cid, emoji: t.emoji, total: t.total, available: t.available } });
    }
    console.log('Seeded sample tools.');
  }

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    const username = process.env.ADMIN_USERNAME || 'saeadmin';
    const password = process.env.ADMIN_PASSWORD || 'RITtools2026';
    const hash = bcrypt.hashSync(password, 10);
    await prisma.user.create({ data: { username, passwordHash: hash, displayName: 'SAE Tools In-charge', role: 'owner' } });
    console.log(`Seeded admin user: ${username}`);
  }

  const settingsCount = await prisma.setting.count();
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
      await prisma.setting.create({ data: { key: k, value: v } });
    }
  }

  const recipientCount = await prisma.emailRecipient.count();
  if (recipientCount === 0) {
    const emailRow = await prisma.setting.findUnique({ where: { key: 'email_address' } });
    if (emailRow && emailRow.value) {
      await prisma.emailRecipient.create({ data: { email: String(emailRow.value).trim().toLowerCase(), recipientType: 'primary', active: 1 } });
    }
  }
}

module.exports = { seed };
// Wrap seed in async for callers
module.exports.seedAsync = seed;
