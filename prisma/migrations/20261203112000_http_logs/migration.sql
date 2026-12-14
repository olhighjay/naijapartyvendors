-- CreateTable
CREATE TABLE "HttpLog" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'request',
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "query" TEXT,
    "statusCode" INTEGER,
    "durationMs" INTEGER,
    "ip" TEXT,
    "userAgent" TEXT,
    "referer" TEXT,
    "errorName" TEXT,
    "errorMessage" TEXT,
    "errorStack" TEXT,
    "route" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HttpLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HttpLog_createdAt_idx" ON "HttpLog"("createdAt");

-- CreateIndex
CREATE INDEX "HttpLog_requestId_idx" ON "HttpLog"("requestId");

-- CreateIndex
CREATE INDEX "HttpLog_path_createdAt_idx" ON "HttpLog"("path", "createdAt");

-- CreateIndex
CREATE INDEX "HttpLog_kind_createdAt_idx" ON "HttpLog"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "HttpLog_statusCode_createdAt_idx" ON "HttpLog"("statusCode", "createdAt");
