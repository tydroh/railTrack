ALTER TABLE "AuthSession" DROP CONSTRAINT "AuthSession_userId_fkey";
ALTER TABLE "UserNotification" DROP CONSTRAINT "UserNotification_favoriteId_fkey";
ALTER TABLE "UserNotification" DROP CONSTRAINT "UserNotification_userId_fkey";

ALTER TABLE "AuthSession"
  ADD CONSTRAINT "AuthSession_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserNotification"
  ADD CONSTRAINT "UserNotification_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserNotification"
  ADD CONSTRAINT "UserNotification_favoriteId_fkey"
  FOREIGN KEY ("favoriteId") REFERENCES "Favorite"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
