-- expand-contract, фаза 2: подіям без власника призначається адміністратор
INSERT INTO "User" ("id", "email", "role")
SELECT '00000000-0000-7000-8000-000000000002', 'system-admin@eventhub.invalid', 'ADMIN'
WHERE EXISTS (SELECT 1 FROM "Event" WHERE "organizerId" IS NULL)
  AND NOT EXISTS (SELECT 1 FROM "User" WHERE "role" = 'ADMIN');

UPDATE "Event"
SET "organizerId" = (SELECT "id" FROM "User" WHERE "role" = 'ADMIN' ORDER BY "createdAt" LIMIT 1)
WHERE "organizerId" IS NULL;
