CREATE TYPE "assistant_action_state" AS ENUM('proposed', 'executed', 'already_present', 'rejected', 'expired', 'failed');--> statement-breakpoint
CREATE TYPE "assistant_answer_length" AS ENUM('short', 'balanced', 'detailed');--> statement-breakpoint
CREATE TYPE "assistant_color" AS ENUM('blue', 'violet', 'pink', 'red', 'orange', 'green', 'teal', 'graphite');--> statement-breakpoint
CREATE TYPE "assistant_face" AS ENUM('smile', 'calm', 'curious', 'wink', 'sleepy', 'glasses');--> statement-breakpoint
CREATE TYPE "assistant_tone" AS ENUM('friendly', 'direct', 'literary', 'playful');--> statement-breakpoint
CREATE TYPE "assistant_run_failure" AS ENUM('stopped', 'expired', 'timeout', 'quota', 'unavailable', 'output_limit', 'context_limit', 'tool_limit', 'step_limit');--> statement-breakpoint
CREATE TYPE "assistant_run_state" AS ENUM('active', 'completed', 'interrupted', 'failed');--> statement-breakpoint
CREATE TYPE "assistant_tool" AS ENUM('searchBooks', 'getBookDetails', 'getMyLibrary', 'getMyPreferences', 'getRecommendations', 'proposeLibraryChange', 'proposePreferencesChange');--> statement-breakpoint
CREATE TYPE "review_state" AS ENUM('completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "interaction_kind" AS ENUM('wishlist', 'reading', 'completed', 'abandoned', 'rating', 'removed');--> statement-breakpoint
CREATE TYPE "interaction_origin" AS ENUM('reader', 'assistant');--> statement-breakpoint
CREATE TYPE "reading_state" AS ENUM('wishlist', 'reading', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "personal_document_format" AS ENUM('epub', 'txt', 'pdf');--> statement-breakpoint
CREATE TYPE "personal_document_state" AS ENUM('queued', 'processing', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "reader_flow" AS ENUM('paginated', 'spread', 'scrolled');--> statement-breakpoint
CREATE TYPE "reader_font" AS ENUM('serif', 'sans');--> statement-breakpoint
CREATE TYPE "reader_theme" AS ENUM('system', 'light', 'sepia', 'dark');--> statement-breakpoint
CREATE TABLE "assistant_action" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"run_id" uuid NOT NULL,
	"state" "assistant_action_state" DEFAULT 'proposed'::"assistant_action_state" NOT NULL,
	"change" jsonb NOT NULL,
	"summary" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assistant_message" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "assistant_message_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assistant_notes" (
	"user_id" text PRIMARY KEY,
	"text" text NOT NULL,
	"run_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assistant_run" (
	"id" uuid PRIMARY KEY,
	"user_id" text NOT NULL,
	"state" "assistant_run_state" DEFAULT 'active'::"assistant_run_state" NOT NULL,
	"failure" "assistant_run_failure",
	"input" text NOT NULL,
	"output" text DEFAULT '' NOT NULL,
	"recommendations" jsonb DEFAULT '[]' NOT NULL,
	"steps" integer DEFAULT 0 NOT NULL,
	"tool_calls" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assistant_settings" (
	"user_id" text PRIMARY KEY,
	"name" text NOT NULL,
	"color" "assistant_color" NOT NULL,
	"face" "assistant_face" NOT NULL,
	"tone" "assistant_tone" NOT NULL,
	"length" "assistant_answer_length" NOT NULL,
	"avoid_spoilers" boolean NOT NULL,
	"reader_name" text NOT NULL,
	"wishes" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assistant_tool_call" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "assistant_tool_call_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"run_id" uuid NOT NULL,
	"name" "assistant_tool" NOT NULL,
	"input" jsonb,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "edition" (
	"id" text PRIMARY KEY,
	"work_id" text NOT NULL,
	"title" text NOT NULL,
	"language" text NOT NULL,
	"isbn" text,
	"pages" integer NOT NULL,
	"source_url" text NOT NULL,
	"publisher" text NOT NULL,
	"license_url" text NOT NULL,
	"rights_note" text NOT NULL,
	"epub_sha256" text NOT NULL,
	"cover_sha256" text NOT NULL,
	"published" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"authors" text[] NOT NULL,
	"genres" text[] NOT NULL,
	"year" integer NOT NULL,
	"search" tsvector NOT NULL
);
--> statement-breakpoint
CREATE TABLE "friendship" (
	"requester_id" text,
	"addressee_id" text,
	"is_accepted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "friendship_pkey" PRIMARY KEY("requester_id","addressee_id"),
	CONSTRAINT "friendship_not_self" CHECK ("requester_id" <> "addressee_id")
);
--> statement-breakpoint
CREATE TABLE "review" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"work_id" text NOT NULL,
	"rating" integer NOT NULL,
	"state" "review_state" NOT NULL,
	"body" text NOT NULL,
	"has_spoilers" boolean NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_user_work" UNIQUE("user_id","work_id"),
	CONSTRAINT "review_rating" CHECK ("rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "review_report" (
	"author_id" text,
	"work_id" text,
	"user_id" text,
	CONSTRAINT "review_report_pkey" PRIMARY KEY("author_id","work_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "review_vote" (
	"review_id" uuid,
	"user_id" text,
	CONSTRAINT "review_vote_pkey" PRIMARY KEY("review_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "account_provider_identity" UNIQUE("provider_id","account_id")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interaction" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "interaction_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"work_id" text NOT NULL,
	"kind" "interaction_kind" NOT NULL,
	"value" integer,
	"origin" "interaction_origin" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "interaction_value" CHECK ("value" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "library_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"work_id" text NOT NULL,
	"state" "reading_state" NOT NULL,
	"rating" integer,
	"revision" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "library_entry_user_work" UNIQUE("user_id","work_id"),
	CONSTRAINT "library_entry_rating" CHECK ("rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "favorite_work" (
	"user_id" text,
	"work_id" text,
	"position" integer NOT NULL,
	CONSTRAINT "favorite_work_pkey" PRIMARY KEY("user_id","work_id")
);
--> statement-breakpoint
CREATE TABLE "preferences" (
	"user_id" text PRIMARY KEY,
	"genres" text[] DEFAULT '{}'::text[] NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmark" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" text NOT NULL,
	"text_id" text NOT NULL,
	"section" integer NOT NULL,
	"start" integer NOT NULL,
	"end" integer NOT NULL,
	"quote" text NOT NULL,
	"note" text,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_range" CHECK ("start" < "end")
);
--> statement-breakpoint
CREATE TABLE "personal_document" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"cover" text,
	"format" "personal_document_format" NOT NULL,
	"state" "personal_document_state" DEFAULT 'queued'::"personal_document_state" NOT NULL,
	"attempt_id" uuid,
	"failure" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reader_question" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reader_question_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reader_settings" (
	"user_id" text PRIMARY KEY,
	"theme" "reader_theme" NOT NULL,
	"font" "reader_font" NOT NULL,
	"font_size" integer NOT NULL,
	"line_height" double precision NOT NULL,
	"flow" "reader_flow" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reader_text" (
	"id" text PRIMARY KEY,
	"edition_id" text UNIQUE,
	"document_id" text UNIQUE,
	"digest" text NOT NULL,
	"text_digest" text NOT NULL,
	"outline" jsonb NOT NULL,
	CONSTRAINT "reader_text_source" CHECK (num_nonnulls("edition_id", "document_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "reading_position" (
	"user_id" text,
	"text_id" text,
	"section" integer NOT NULL,
	"offset" integer NOT NULL,
	"progress" double precision NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_position_pkey" PRIMARY KEY("user_id","text_id"),
	CONSTRAINT "reading_position_progress" CHECK ("progress" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "operation_receipt" (
	"user_id" text,
	"operation_id" text,
	"fingerprint" text NOT NULL,
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "operation_receipt_pkey" PRIMARY KEY("user_id","operation_id")
);
--> statement-breakpoint
CREATE INDEX "assistant_action_run_idx" ON "assistant_action" ("run_id");--> statement-breakpoint
CREATE INDEX "assistant_message_user_idx" ON "assistant_message" ("user_id","sent_at");--> statement-breakpoint
CREATE INDEX "assistant_notes_run_idx" ON "assistant_notes" ("run_id");--> statement-breakpoint
CREATE INDEX "assistant_run_user_idx" ON "assistant_run" ("user_id","created_at","id");--> statement-breakpoint
CREATE UNIQUE INDEX "assistant_run_active" ON "assistant_run" ("user_id") WHERE "state" = 'active';--> statement-breakpoint
CREATE INDEX "assistant_tool_call_run_idx" ON "assistant_tool_call" ("run_id");--> statement-breakpoint
CREATE INDEX "edition_work_idx" ON "edition" ("work_id");--> statement-breakpoint
CREATE INDEX "work_search_idx" ON "work" USING gin ("search");--> statement-breakpoint
CREATE UNIQUE INDEX "friendship_pair" ON "friendship" (least("requester_id", "addressee_id"),greatest("requester_id", "addressee_id"));--> statement-breakpoint
CREATE INDEX "friendship_addressee_idx" ON "friendship" ("addressee_id");--> statement-breakpoint
CREATE INDEX "review_work_idx" ON "review" ("work_id");--> statement-breakpoint
CREATE INDEX "review_report_user_idx" ON "review_report" ("user_id");--> statement-breakpoint
CREATE INDEX "review_vote_user_idx" ON "review_vote" ("user_id");--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");--> statement-breakpoint
CREATE INDEX "interaction_user_work_idx" ON "interaction" ("user_id","work_id");--> statement-breakpoint
CREATE INDEX "bookmark_user_text_idx" ON "bookmark" ("user_id","text_id");--> statement-breakpoint
CREATE INDEX "bookmark_text_idx" ON "bookmark" ("text_id");--> statement-breakpoint
CREATE INDEX "personal_document_user_idx" ON "personal_document" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "reader_question_user_idx" ON "reader_question" ("user_id","asked_at");--> statement-breakpoint
CREATE INDEX "reading_position_recent_idx" ON "reading_position" ("user_id","saved_at");--> statement-breakpoint
CREATE INDEX "reading_position_text_idx" ON "reading_position" ("text_id");--> statement-breakpoint
ALTER TABLE "assistant_action" ADD CONSTRAINT "assistant_action_run_id_assistant_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "assistant_run"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_message" ADD CONSTRAINT "assistant_message_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_notes" ADD CONSTRAINT "assistant_notes_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_notes" ADD CONSTRAINT "assistant_notes_run_id_assistant_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "assistant_run"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_run" ADD CONSTRAINT "assistant_run_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_settings" ADD CONSTRAINT "assistant_settings_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "assistant_tool_call" ADD CONSTRAINT "assistant_tool_call_run_id_assistant_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "assistant_run"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "edition" ADD CONSTRAINT "edition_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "friendship" ADD CONSTRAINT "friendship_requester_id_user_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "friendship" ADD CONSTRAINT "friendship_addressee_id_user_id_fkey" FOREIGN KEY ("addressee_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "review_report" ADD CONSTRAINT "review_report_author_id_user_id_fkey" FOREIGN KEY ("author_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "review_report" ADD CONSTRAINT "review_report_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "review_report" ADD CONSTRAINT "review_report_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "review_vote" ADD CONSTRAINT "review_vote_review_id_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "review"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "review_vote" ADD CONSTRAINT "review_vote_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "interaction" ADD CONSTRAINT "interaction_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "interaction" ADD CONSTRAINT "interaction_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "library_entry" ADD CONSTRAINT "library_entry_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "library_entry" ADD CONSTRAINT "library_entry_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "favorite_work" ADD CONSTRAINT "favorite_work_user_id_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "preferences"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "favorite_work" ADD CONSTRAINT "favorite_work_work_id_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "work"("id");--> statement-breakpoint
ALTER TABLE "preferences" ADD CONSTRAINT "preferences_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_text_id_reader_text_id_fkey" FOREIGN KEY ("text_id") REFERENCES "reader_text"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "personal_document" ADD CONSTRAINT "personal_document_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reader_question" ADD CONSTRAINT "reader_question_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reader_settings" ADD CONSTRAINT "reader_settings_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reader_text" ADD CONSTRAINT "reader_text_edition_id_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "edition"("id");--> statement-breakpoint
ALTER TABLE "reader_text" ADD CONSTRAINT "reader_text_document_id_personal_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "personal_document"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reading_position" ADD CONSTRAINT "reading_position_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reading_position" ADD CONSTRAINT "reading_position_text_id_reader_text_id_fkey" FOREIGN KEY ("text_id") REFERENCES "reader_text"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "operation_receipt" ADD CONSTRAINT "operation_receipt_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;