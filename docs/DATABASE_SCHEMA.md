# LinkScope — Database Schema (PostgreSQL / Prisma)

## Entity relationship summary
- **User** 1—N **Link**
- **User** 1—N **Collection**
- **Collection** 1—N **Link** (optional)
- **Link** N—N **Tag** (through LinkTag)
- **Link** 1—N **ClickEvent**
- **Link** 1—N **LinkCheck**
- **Link** 1—N **Report**
- **User** 1—N **Notification**
- **User** 1—N **AuditLog** (as actor)

## Prisma schema (proposed)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

enum LinkStatus {
  HEALTHY
  WARNING
  BROKEN
  UNKNOWN
}

enum ReportStatus {
  OPEN
  REVIEWED
  RESOLVED
  DISMISSED
}

model User {
  id             String    @id @default(cuid())
  name           String
  email          String    @unique
  passwordHash   String
  role           Role      @default(USER)
  image          String?
  bio            String?
  emailVerified  DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  links          Link[]
  collections    Collection[]
  tags           Tag[]
  notifications  Notification[]
  auditLogs      AuditLog[] @relation("ActorLogs")
  reports        Report[]   @relation("Reporter")
  resetTokens    PasswordResetToken[]
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  tokenHash String   @unique
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model Collection {
  id          String   @id @default(cuid())
  name        String
  description String?
  color       String?
  userId      String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user  User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  links Link[]

  @@unique([userId, name])
  @@index([userId])
}

model Link {
  id            String     @id @default(cuid())
  originalUrl   String
  shortCode     String     @unique
  title         String?
  description   String?
  imageUrl      String?
  faviconUrl    String?
  siteName      String?
  notes         String?
  isFavorite    Boolean    @default(false)
  isActive      Boolean    @default(true)

  status        LinkStatus @default(UNKNOWN)
  lastCheckedAt DateTime?
  lastStatusCode Int?
  lastResponseMs Int?

  clickCount    Int        @default(0)
  uniqueVisitors Int       @default(0)

  userId        String
  collectionId  String?
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt

  user       User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  collection Collection? @relation(fields: [collectionId], references: [id], onDelete: SetNull)
  tags       LinkTag[]
  clicks     ClickEvent[]
  checks     LinkCheck[]
  reports    Report[]

  @@index([userId, createdAt])
  @@index([userId, status])
  @@index([collectionId])
  @@index([shortCode])
}

model Tag {
  id        String   @id @default(cuid())
  name      String
  color     String?
  userId    String
  createdAt DateTime @default(now())

  user  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  links LinkTag[]

  @@unique([userId, name])
  @@index([userId])
}

model LinkTag {
  linkId String
  tagId  String

  link Link @relation(fields: [linkId], references: [id], onDelete: Cascade)
  tag  Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([linkId, tagId])
  @@index([tagId])
}

model ClickEvent {
  id          String   @id @default(cuid())
  linkId      String
  createdAt   DateTime @default(now())
  referrer    String?
  referrerHost String?
  country     String?   // coarse geo (e.g. "EG"), from edge header; no IP stored
  deviceType  String?   // desktop | mobile | tablet | bot | unknown
  browser     String?
  os          String?
  visitorHash String?   // salted daily hash for unique estimate, not reversible

  link Link @relation(fields: [linkId], references: [id], onDelete: Cascade)

  @@index([linkId, createdAt])
  @@index([createdAt])
}

model LinkCheck {
  id           String     @id @default(cuid())
  linkId       String
  status       LinkStatus
  statusCode   Int?
  responseMs   Int?
  finalUrl     String?
  redirectCount Int       @default(0)
  error        String?
  checkedAt    DateTime   @default(now())

  link Link @relation(fields: [linkId], references: [id], onDelete: Cascade)

  @@index([linkId, checkedAt])
}

model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String   // LINK_BROKEN | LINK_RECOVERED | SYSTEM
  title     String
  message   String
  linkId    String?
  readAt    DateTime?
  createdAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, readAt, createdAt])
}

model Report {
  id         String       @id @default(cuid())
  linkId     String
  reporterId String?
  reason     String
  details    String?
  status     ReportStatus @default(OPEN)
  createdAt  DateTime     @default(now())
  updatedAt  DateTime     @updatedAt

  link     Link  @relation(fields: [linkId], references: [id], onDelete: Cascade)
  reporter User? @relation("Reporter", fields: [reporterId], references: [id], onDelete: SetNull)

  @@index([status, createdAt])
  @@index([linkId])
}

model AuditLog {
  id         String   @id @default(cuid())
  actorId    String?
  action     String   // e.g. USER_ROLE_CHANGED, LINK_DISABLED, REPORT_RESOLVED
  targetType String?
  targetId   String?
  metadata   Json?
  createdAt  DateTime @default(now())

  actor User? @relation("ActorLogs", fields: [actorId], references: [id], onDelete: SetNull)

  @@index([createdAt])
  @@index([actorId])
}
```

## Notes
- `shortCode` is unique and indexed for fast redirect lookup.
- `ClickEvent` stores no raw IP. `visitorHash` is a salted hash (salt from env) rotated daily for privacy-friendly unique counts.
- `LinkCheck` keeps history; latest state is denormalized on `Link` for fast list/dashboard queries.
- Aggregates (`clickCount`, `uniqueVisitors`) are denormalized for dashboard speed; source of truth remains `ClickEvent`.
- Cascade deletes keep orphan data out; `SetNull` used where history should survive (report reporter, audit actor).
