-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "input_type" VARCHAR(10) NOT NULL DEFAULT 'text',
ADD COLUMN     "audio_file_id" TEXT,
ADD COLUMN     "confidence" REAL;

-- CreateIndex
CREATE UNIQUE INDEX "chat_messages_audio_file_id_key" ON "chat_messages"("audio_file_id");

-- CreateIndex
CREATE INDEX "chat_messages_input_type_idx" ON "chat_messages"("input_type");

-- CreateIndex
CREATE INDEX "chat_messages_confidence_idx" ON "chat_messages"("confidence");

-- CreateTable
CREATE TABLE "audio_files" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(50) NOT NULL,
    "file_size" INTEGER NOT NULL,
    "transcription" TEXT,
    "confidence" REAL,
    "duration" REAL,
    "language" VARCHAR(10),
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "error_message" TEXT,
    "file_path" VARCHAR(500) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audio_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audio_files_session_id_created_at_idx" ON "audio_files"("session_id", "created_at");

-- CreateIndex
CREATE INDEX "audio_files_user_id_status_idx" ON "audio_files"("user_id", "status");

-- CreateIndex
CREATE INDEX "audio_files_expires_at_idx" ON "audio_files"("expires_at");

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_audio_file_id_fkey" FOREIGN KEY ("audio_file_id") REFERENCES "audio_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audio_files" ADD CONSTRAINT "audio_files_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "chat_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audio_files" ADD CONSTRAINT "audio_files_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;