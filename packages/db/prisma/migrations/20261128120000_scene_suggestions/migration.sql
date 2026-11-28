-- CreateTable
CREATE TABLE "scene_suggestion" (
    "id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scene_suggestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "scene_suggestion_createdAt_idx" ON "scene_suggestion"("createdAt");

-- CreateIndex
CREATE INDEX "scene_suggestion_userId_idx" ON "scene_suggestion"("userId");

-- AddForeignKey
ALTER TABLE "scene_suggestion" ADD CONSTRAINT "scene_suggestion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
