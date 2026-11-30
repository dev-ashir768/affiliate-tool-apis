-- Affimatic Creator Search filters: avg views + post-rate proxy columns
ALTER TABLE "CreatorDiscoveryProfile"
ADD COLUMN IF NOT EXISTS "avgEcVideoViewCount" INTEGER,
ADD COLUMN IF NOT EXISTS "videoPostCount" INTEGER;

CREATE INDEX IF NOT EXISTS "CreatorDiscoveryProfile_avgEcVideoViewCount_idx"
  ON "CreatorDiscoveryProfile"("avgEcVideoViewCount");

CREATE INDEX IF NOT EXISTS "CreatorDiscoveryProfile_videoPostCount_idx"
  ON "CreatorDiscoveryProfile"("videoPostCount");
