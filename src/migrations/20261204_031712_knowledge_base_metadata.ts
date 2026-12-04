import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_articles_content_type" AS ENUM('lesson', 'document', 'presentation', 'link', 'tool');
    ALTER TABLE "knowledge_topics" ADD COLUMN "slug" varchar;
    ALTER TABLE "articles" ADD COLUMN "slug" varchar;
    ALTER TABLE "articles" ADD COLUMN "content_type" "enum_articles_content_type" DEFAULT 'document' NOT NULL;
    ALTER TABLE "articles" ADD COLUMN "source" varchar;
    ALTER TABLE "articles" ADD COLUMN "tool_url" varchar;
    ALTER TABLE "articles_locales" ADD COLUMN "tool_access" varchar;
    CREATE UNIQUE INDEX "knowledge_topics_slug_idx" ON "knowledge_topics" USING btree ("slug");
    CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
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
