-- CreateTable
CREATE TABLE "scene_feedback" (
    "id" TEXT NOT NULL,
    "sceneId" TEXT NOT NULL,
    "userId" TEXT,
    "rating" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scene_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "scene_feedback_sceneId_idx" ON "scene_feedback"("sceneId");

-- CreateIndex
CREATE INDEX "scene_feedback_createdAt_idx" ON "scene_feedback"("createdAt");

-- AddForeignKey
ALTER TABLE "scene_feedback" ADD CONSTRAINT "scene_feedback_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "scene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scene_feedback" ADD CONSTRAINT "scene_feedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

