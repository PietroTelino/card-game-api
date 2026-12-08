-- AlterTable
ALTER TABLE "decks" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'starter';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "free_packs" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "gold" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "rubies" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "starter_granted" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "user_cards" (
    "user_id" UUID NOT NULL,
    "card_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "user_cards_pkey" PRIMARY KEY ("user_id","card_id")
);

-- AddForeignKey
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
