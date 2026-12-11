CREATE TABLE "tiktok_connections" (
    "user_id" UUID NOT NULL,
    "open_id" VARCHAR(128) NOT NULL,
    "access_token_encrypted" TEXT NOT NULL,
    "refresh_token_encrypted" TEXT NOT NULL,
    "scopes" TEXT NOT NULL,
    "access_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "refresh_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tiktok_connections_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "tiktok_oauth_states" (
    "state_hash" CHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tiktok_oauth_states_pkey" PRIMARY KEY ("state_hash")
);

CREATE TABLE "tiktok_data_exports" (
    "request_id" VARCHAR(32) NOT NULL,
    "user_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tiktok_data_exports_pkey" PRIMARY KEY ("request_id")
);

CREATE INDEX "tiktok_oauth_states_expires_at_idx" ON "tiktok_oauth_states"("expires_at");
CREATE INDEX "tiktok_data_exports_user_id_created_at_idx" ON "tiktok_data_exports"("user_id", "created_at");

ALTER TABLE "tiktok_connections"
    ADD CONSTRAINT "tiktok_connections_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tiktok_oauth_states"
    ADD CONSTRAINT "tiktok_oauth_states_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "tiktok_oauth_states_device_id_fkey"
    FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tiktok_data_exports"
    ADD CONSTRAINT "tiktok_data_exports_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "tiktok_data_exports_device_id_fkey"
    FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
