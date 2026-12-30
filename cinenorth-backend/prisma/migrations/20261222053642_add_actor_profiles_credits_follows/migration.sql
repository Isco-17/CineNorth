-- AlterTable
ALTER TABLE "films" ADD COLUMN     "is_showreel" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "facebook_url" TEXT,
ADD COLUMN     "headshot" VARCHAR(500),
ADD COLUMN     "instagram_url" TEXT,
ADD COLUMN     "location" VARCHAR(255),
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "x_url" TEXT,
ADD COLUMN     "youtube_url" TEXT;

-- CreateTable
CREATE TABLE "film_credits" (
    "id" TEXT NOT NULL,
    "film_id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "actor_name" VARCHAR(120) NOT NULL,
    "role" VARCHAR(120) NOT NULL,

    CONSTRAINT "film_credits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follows" (
    "id" TEXT NOT NULL,
    "follower_id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "follows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "film_credits_film_id_actor_id_key" ON "film_credits"("film_id", "actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "follows_follower_id_actor_id_key" ON "follows"("follower_id", "actor_id");

-- AddForeignKey
ALTER TABLE "film_credits" ADD CONSTRAINT "film_credits_film_id_fkey" FOREIGN KEY ("film_id") REFERENCES "films"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_fkey" FOREIGN KEY ("follower_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "follows" ADD CONSTRAINT "follows_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
