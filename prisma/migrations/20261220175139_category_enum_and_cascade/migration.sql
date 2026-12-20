BEGIN;

CREATE TYPE "Category" AS ENUM ('sale', 'service', 'job', 'other');

ALTER TABLE "Announcement"
ALTER COLUMN "category" TYPE "Category"
USING "category"::"Category";

ALTER TABLE "Announcement"
DROP CONSTRAINT "Announcement_userId_fkey";

ALTER TABLE "Announcement"
ADD CONSTRAINT "Announcement_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;