import { PrismaClient, type LinkStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

/** Small deterministic PRNG so demo charts look the same on every seed run. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261213);
const pick = <T>(items: T[]) => items[Math.floor(rand() * items.length)];

const DEVICES = ["desktop", "desktop", "mobile", "mobile", "mobile", "tablet"];
const BROWSERS = ["Chrome", "Chrome", "Safari", "Firefox", "Edge"];
const OS_LIST = ["Windows", "macOS", "iOS", "Android", "Linux"];
const COUNTRIES = ["Egypt", "Saudi Arabia", "United Arab Emirates", "United States", "Germany", "United Kingdom", "India", "Turkey"];
const REFERRERS = [
  { referrer: "https://twitter.com/", referrerHost: "twitter.com" },
  { referrer: "https://www.google.com/", referrerHost: "google.com" },
  { referrer: "https://www.linkedin.com/", referrerHost: "linkedin.com" },
  { referrer: "https://github.com/", referrerHost: "github.com" },
  { referrer: "https://www.facebook.com/", referrerHost: "facebook.com" },
  { referrer: null, referrerHost: null },
  { referrer: null, referrerHost: null },
  { referrer: null, referrerHost: null },
];

type LinkSeed = {
  shortCode: string;
  originalUrl: string;
  title: string;
  description: string;
  siteName: string;
  status: LinkStatus;
  statusCode: number;
  responseMs: number;
  favorite?: boolean;
  active?: boolean;
  collection?: string;
  tags?: string[];
  /** Approximate clicks per day. */
  daily: number;
  /** Size of the unique-visitor pool. */
  pool: number;
  notes?: string;
};

const DEMO_LINKS: LinkSeed[] = [
  {
    shortCode: "ghdemo1",
    originalUrl: "https://github.com/",
    title: "GitHub",
    description: "Where the world builds software. Host and review code, manage projects and build software alongside 100 million developers.",
    siteName: "github.com",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 214,
    favorite: true,
    collection: "Work",
    tags: ["opensource", "tools"],
    daily: 26,
    pool: 60,
    notes: "Main source for open-source references.",
  },
  {
    shortCode: "nextdoc",
    originalUrl: "https://nextjs.org/docs",
    title: "Next.js Docs",
    description: "The official documentation for Next.js, the React framework for the web.",
    siteName: "nextjs.org",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 168,
    favorite: true,
    collection: "Work",
    tags: ["docs", "dev"],
    daily: 19,
    pool: 42,
  },
  {
    shortCode: "prismad",
    originalUrl: "https://www.prisma.io/docs",
    title: "Prisma Docs",
    description: "Prisma is the next-generation ORM for Node.js and TypeScript.",
    siteName: "prisma.io",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 192,
    collection: "Work",
    tags: ["docs", "dev"],
    daily: 12,
    pool: 30,
  },
  {
    shortCode: "dubco",
    originalUrl: "https://dub.co/",
    title: "Dub — Link Management",
    description: "An open-source link management platform for modern marketing teams.",
    siteName: "dub.co",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 240,
    favorite: true,
    collection: "Design",
    tags: ["design", "tools"],
    daily: 22,
    pool: 48,
  },
  {
    shortCode: "figma1",
    originalUrl: "https://www.figma.com/",
    title: "Figma",
    description: "Figma is the collaborative interface design tool.",
    siteName: "figma.com",
    status: "WARNING",
    statusCode: 429,
    responseMs: 1840,
    collection: "Design",
    tags: ["design", "tools"],
    daily: 9,
    pool: 24,
    notes: "Rate limited when health checks run too often.",
  },
  {
    shortCode: "vercel",
    originalUrl: "https://vercel.com/",
    title: "Vercel",
    description: "Vercel's frontend cloud gives developers the frameworks, workflows, and infrastructure to build a faster, more personalized web.",
    siteName: "vercel.com",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 156,
    collection: "Work",
    tags: ["dev", "tools"],
    daily: 7,
    pool: 20,
  },
  {
    shortCode: "nprnews",
    originalUrl: "https://www.npr.org/",
    title: "NPR",
    description: "News and culture from National Public Radio.",
    siteName: "npr.org",
    status: "BROKEN",
    statusCode: 404,
    responseMs: 980,
    collection: "Reading",
    tags: ["news"],
    daily: 5,
    pool: 14,
    notes: "Old link — the article moved.",
  },
  {
    shortCode: "openai",
    originalUrl: "https://openai.com/",
    title: "OpenAI",
    description: "Creating safe AGI that benefits all of humanity.",
    siteName: "openai.com",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 305,
    favorite: true,
    collection: "Reading",
    tags: ["ai"],
    daily: 15,
    pool: 35,
  },
  {
    shortCode: "tailwind",
    originalUrl: "https://tailwindcss.com/",
    title: "Tailwind CSS",
    description: "Rapidly build modern websites without ever leaving your HTML.",
    siteName: "tailwindcss.com",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 144,
    collection: "Work",
    tags: ["docs", "design"],
    daily: 6,
    pool: 18,
  },
  {
    shortCode: "unsplash",
    originalUrl: "https://unsplash.com/",
    title: "Unsplash",
    description: "Beautiful, free images and photos that you can download and use for any project.",
    siteName: "unsplash.com",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 210,
    collection: "Design",
    tags: ["design", "media"],
    daily: 8,
    pool: 21,
  },
  {
    shortCode: "notion",
    originalUrl: "https://www.notion.so/",
    title: "Notion",
    description: "A new tool that blends your everyday work apps into one.",
    siteName: "notion.so",
    status: "HEALTHY",
    statusCode: 200,
    responseMs: 260,
    collection: "Work",
    tags: ["tools", "productivity"],
    daily: 4,
    pool: 12,
  },
  {
    shortCode: "oldblog",
    originalUrl: "https://example.com/old-blog-post",
    title: "Old Blog Post",
    description: "A retired article kept for reference.",
    siteName: "example.com",
    status: "BROKEN",
    statusCode: 410,
    responseMs: 340,
    active: false,
    tags: ["archive"],
    daily: 1,
    pool: 6,
    notes: "Gone for good — should be removed eventually.",
  },
];

const EXTRA_USERS = [
  { name: "Mona Adel", email: "mona@example.com", role: "USER" as const },
  { name: "Youssef Karim", email: "youssef@example.com", role: "USER" as const },
  { name: "Sara Nabil", email: "sara@example.com", role: "USER" as const },
];

function daysAgo(days: number, hour = 12) {
  const date = new Date();
  date.setHours(hour, Math.floor(rand() * 60), Math.floor(rand() * 60), 0);
  date.setDate(date.getDate() - days);
  return date;
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@linkscope.dev";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "AdminUser123!";
  const adminName = process.env.SEED_ADMIN_NAME || "Admin";

  const demoEmail = "demo@linkscope.dev";
  const demoPassword = "DemoUser123!";

  const [adminHash, demoHash, userHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(demoPassword, 10),
    bcrypt.hash("UserPass123!", 10),
  ]);

  const admin = await db.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", passwordHash: adminHash, name: adminName },
    create: { name: adminName, email: adminEmail, passwordHash: adminHash, role: "ADMIN" },
  });

  const demo = await db.user.upsert({
    where: { email: demoEmail },
    update: { passwordHash: demoHash, name: "Demo User" },
    create: {
      name: "Demo User",
      email: demoEmail,
      passwordHash: demoHash,
      role: "USER",
      bio: "Product designer & link hoarder. This is the demo account.",
    },
  });

  // Fresh demo activity on every seed run (links/collections/tags stay).
  await db.report.deleteMany({ where: { reporterId: demo.id } });
  await db.linkCheck.deleteMany({ where: { link: { userId: demo.id } } });
  await db.clickEvent.deleteMany({ where: { link: { userId: demo.id } } });
  await db.notification.deleteMany({ where: { userId: demo.id } });

  const collections: Record<string, { id: string }> = {};
  const collectionSeed = [
    { name: "Work", description: "Day-to-day tools and references", color: "#e11d48" },
    { name: "Design", description: "Inspiration and design resources", color: "#8b5cf6" },
    { name: "Reading", description: "Articles and long reads", color: "#0ea5e9" },
  ];

  for (const c of collectionSeed) {
    collections[c.name] = await db.collection.upsert({
      where: { userId_name: { userId: demo.id, name: c.name } },
      update: { description: c.description, color: c.color },
      create: { userId: demo.id, ...c },
    });
  }

  const tagNames = ["opensource", "tools", "docs", "dev", "design", "ai", "news", "media", "productivity", "archive"];
  const tagColors: Record<string, string> = {
    opensource: "#f97316",
    tools: "#e11d48",
    docs: "#0ea5e9",
    dev: "#6366f1",
    design: "#8b5cf6",
    ai: "#10b981",
    news: "#f59e0b",
    media: "#ec4899",
    productivity: "#14b8a6",
    archive: "#64748b",
  };
  const tags: Record<string, { id: string }> = {};
  for (const name of tagNames) {
    tags[name] = await db.tag.upsert({
      where: { userId_name: { userId: demo.id, name } },
      update: { color: tagColors[name] },
      create: { userId: demo.id, name, color: tagColors[name] },
    });
  }

  let totalClicks = 0;

  for (const seed of DEMO_LINKS) {
    const link = await db.link.upsert({
      where: { shortCode: seed.shortCode },
      update: {
        title: seed.title,
        description: seed.description,
        siteName: seed.siteName,
        status: seed.status,
        isFavorite: seed.favorite ?? false,
        isActive: seed.active ?? true,
        notes: seed.notes ?? null,
        lastStatusCode: seed.statusCode,
        lastResponseMs: seed.responseMs,
        lastCheckedAt: daysAgo(0, 9),
        collectionId: seed.collection ? collections[seed.collection].id : null,
      },
      create: {
        shortCode: seed.shortCode,
        originalUrl: seed.originalUrl,
        title: seed.title,
        description: seed.description,
        siteName: seed.siteName,
        status: seed.status,
        isFavorite: seed.favorite ?? false,
        isActive: seed.active ?? true,
        notes: seed.notes ?? null,
        lastStatusCode: seed.statusCode,
        lastResponseMs: seed.responseMs,
        lastCheckedAt: daysAgo(0, 9),
        userId: demo.id,
        collectionId: seed.collection ? collections[seed.collection].id : null,
        createdAt: daysAgo(60, 10),
      },
    });

    for (const tagName of seed.tags ?? []) {
      await db.linkTag.upsert({
        where: { linkId_tagId: { linkId: link.id, tagId: tags[tagName].id } },
        update: {},
        create: { linkId: link.id, tagId: tags[tagName].id },
      });
    }

    // Realistic click stream over the last 30 days (today + 29 previous days).
    const events: {
      linkId: string;
      createdAt: Date;
      referrer: string | null;
      referrerHost: string | null;
      country: string;
      deviceType: string;
      browser: string;
      os: string;
      visitorHash: string;
    }[] = [];
    const visitors = Array.from({ length: seed.pool }, (_, i) => `demo-${seed.shortCode}-v${i}`);

    for (let day = 29; day >= 0; day--) {
      // Weekend dip + slow upward trend.
      const date = daysAgo(day);
      const weekend = date.getDay() === 5 || date.getDay() === 6;
      const trend = 0.7 + (29 - day) * 0.02;
      const factor = (weekend ? 0.55 : 1) * trend;
      const count = Math.max(0, Math.round(seed.daily * factor * (0.55 + rand() * 0.9)));

      for (let i = 0; i < count; i++) {
        const ref = pick(REFERRERS);
        events.push({
          linkId: link.id,
          createdAt: daysAgo(day, 8 + Math.floor(rand() * 13)),
          referrer: ref.referrer,
          referrerHost: ref.referrerHost,
          country: pick(COUNTRIES),
          deviceType: pick(DEVICES),
          browser: pick(BROWSERS),
          os: pick(OS_LIST),
          visitorHash: pick(visitors),
        });
      }
    }

    for (let i = 0; i < events.length; i += 500) {
      await db.clickEvent.createMany({ data: events.slice(i, i + 500) });
    }

    const uniqueVisitors = new Set(events.map((e) => e.visitorHash)).size;
    totalClicks += events.length;

    await db.link.update({
      where: { id: link.id },
      data: { clickCount: events.length, uniqueVisitors },
    });

    // Health check history.
    for (let i = 9; i >= 0; i--) {
      const drift = Math.round((rand() - 0.5) * 120);
      await db.linkCheck.create({
        data: {
          linkId: link.id,
          status: seed.status,
          statusCode: seed.statusCode,
          responseMs: Math.max(60, seed.responseMs + drift),
          finalUrl: seed.originalUrl,
          redirectCount: rand() > 0.8 ? 1 : 0,
          checkedAt: daysAgo(i, 6),
        },
      });
    }
  }

  const demoLinks = await db.link.findMany({ where: { userId: demo.id } });

  // Reports from visitors (shown in the admin dashboard).
  const broken = demoLinks.filter((l) => l.status === "BROKEN");
  if (broken[0]) {
    await db.report.create({
      data: {
        linkId: broken[0].id,
        reason: "Broken destination",
        details: "This short link returns a 404. Please check or disable it.",
        status: "OPEN",
        createdAt: daysAgo(1, 15),
      },
    });
  }
  if (broken[1]) {
    await db.report.create({
      data: {
        linkId: broken[1].id,
        reason: "Spam / misleading",
        details: "Destination no longer matches what the link promised.",
        status: "REVIEWED",
        reporterId: demo.id,
        createdAt: daysAgo(6, 11),
      },
    });
  }
  if (demoLinks[0]) {
    await db.report.create({
      data: {
        linkId: demoLinks[0].id,
        reason: "Wrong destination",
        details: "Resolved after the owner updated the URL.",
        status: "RESOLVED",
        createdAt: daysAgo(14, 17),
      },
    });
  }

  await db.notification.createMany({
    data: [
      {
        userId: demo.id,
        type: "link_broken",
        title: "Link is broken",
        message: "“NPR” returned HTTP 404 during the last health check.",
        linkId: broken[0]?.id ?? null,
        createdAt: daysAgo(1, 9),
      },
      {
        userId: demo.id,
        type: "milestone",
        title: "5,000 clicks reached",
        message: "Your links passed 5,000 total clicks. Nice work!",
        createdAt: daysAgo(3, 18),
      },
      {
        userId: demo.id,
        type: "report",
        title: "New report on your link",
        message: "A visitor reported “Old Blog Post” as broken.",
        createdAt: daysAgo(6, 12),
        readAt: daysAgo(5, 10),
      },
    ],
  });

  await db.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "user.role_changed", targetType: "user", targetId: demo.id, metadata: { from: "USER", to: "USER" }, createdAt: daysAgo(2, 10) },
      { actorId: admin.id, action: "report.resolved", targetType: "report", targetId: demoLinks[0]?.id ?? null, metadata: { reason: "wrong_destination" }, createdAt: daysAgo(12, 16) },
      { actorId: demo.id, action: "link.created", targetType: "link", targetId: demoLinks[0]?.id ?? null, metadata: { shortCode: demoLinks[0]?.shortCode }, createdAt: daysAgo(20, 13) },
    ],
  });

  // A few other accounts so the admin area has real data to show.
  for (const extra of EXTRA_USERS) {
    const user = await db.user.upsert({
      where: { email: extra.email },
      update: {},
      create: { name: extra.name, email: extra.email, passwordHash: userHash, role: extra.role, createdAt: daysAgo(20 + Math.floor(rand() * 30)) },
    });
    const code = extra.email.split("@")[0] + "lnk";
    await db.link.upsert({
      where: { shortCode: code },
      update: {},
      create: {
        shortCode: code,
        originalUrl: "https://www.wikipedia.org/",
        title: `${extra.name.split(" ")[0]}'s link`,
        siteName: "wikipedia.org",
        status: "HEALTHY",
        lastStatusCode: 200,
        lastResponseMs: 180,
        lastCheckedAt: daysAgo(0, 8),
        userId: user.id,
        createdAt: daysAgo(10),
      },
    });
  }

  console.log("Seed complete.");
  console.log(`  Admin: ${admin.email} / ${adminPassword}`);
  console.log(`  Demo:  ${demoEmail} / ${demoPassword}`);
  console.log(`  Demo links: ${DEMO_LINKS.length}, demo clicks: ${totalClicks}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
