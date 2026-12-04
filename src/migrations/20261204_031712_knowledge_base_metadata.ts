import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_content_type" AS ENUM('lesson', 'document', 'presentation', 'link', 'tool');
  CREATE TABLE "articles_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar,
  	"locale" "_locales"
  );
  
  ALTER TABLE "knowledge_topics" ADD COLUMN "slug" varchar;
  ALTER TABLE "articles" ADD COLUMN "slug" varchar;
  ALTER TABLE "articles" ADD COLUMN "content_type" "enum_articles_content_type" DEFAULT 'document' NOT NULL;
  ALTER TABLE "articles" ADD COLUMN "source" varchar;
  ALTER TABLE "articles" ADD COLUMN "tool_url" varchar;
  ALTER TABLE "articles_locales" ADD COLUMN "tool_access" varchar;
  ALTER TABLE "articles_texts" ADD CONSTRAINT "articles_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_texts_order_parent" ON "articles_texts" USING btree ("order","parent_id");
  CREATE INDEX "articles_texts_locale_parent" ON "articles_texts" USING btree ("locale","parent_id");
  CREATE UNIQUE INDEX "knowledge_topics_slug_idx" ON "knowledge_topics" USING btree ("slug");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_texts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_texts" CASCADE;
  DROP INDEX "knowledge_topics_slug_idx";
  DROP INDEX "articles_slug_idx";
  ALTER TABLE "knowledge_topics" DROP COLUMN "slug";
  ALTER TABLE "articles" DROP COLUMN "slug";
  ALTER TABLE "articles" DROP COLUMN "content_type";
  ALTER TABLE "articles" DROP COLUMN "source";
  ALTER TABLE "articles" DROP COLUMN "tool_url";
  ALTER TABLE "articles_locales" DROP COLUMN "tool_access";
  DROP TYPE "public"."enum_articles_content_type";`)
}
