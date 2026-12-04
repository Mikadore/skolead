import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lessons_blocks_overview_phases_icon" AS ENUM('calendar', 'phone', 'lock', 'users', 'shield', 'zap');
  CREATE TYPE "public"."enum_lessons_blocks_overview_phases_accent" AS ENUM('blue', 'amber', 'violet', 'green');
  CREATE TYPE "public"."enum_lessons_blocks_info_cards_items_icon" AS ENUM('calendar', 'phone', 'lock', 'users', 'shield', 'zap');
  CREATE TYPE "public"."enum_lessons_blocks_info_cards_items_accent" AS ENUM('blue', 'amber', 'violet', 'green');
  CREATE TYPE "public"."enum_lessons_blocks_info_cards_layout" AS ENUM('cards', 'list');
  CREATE TYPE "public"."enum_lessons_blocks_info_columns_columns_icon" AS ENUM('calendar', 'phone', 'lock', 'users', 'shield', 'zap');
  CREATE TYPE "public"."enum_lessons_blocks_info_columns_columns_accent" AS ENUM('blue', 'amber', 'violet', 'green');
  CREATE TYPE "public"."enum_lessons_blocks_note_tone" AS ENUM('tip', 'timeline');
  CREATE TYPE "public"."enum_lessons_blocks_true_false_correct" AS ENUM('isTrue', 'isFalse');
  CREATE TYPE "public"."enum_lessons_blocks_recap_true_false_correct" AS ENUM('isTrue', 'isFalse');
  CREATE TABLE "lessons_blocks_overview_phases" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_lessons_blocks_overview_phases_icon" DEFAULT 'calendar' NOT NULL,
  	"accent" "enum_lessons_blocks_overview_phases_accent" DEFAULT 'blue' NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_overview_phases_locales" (
  	"eyebrow" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_overview" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"required" boolean,
  	"source_href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_overview_locales" (
  	"title" varchar NOT NULL,
  	"intro" varchar NOT NULL,
  	"source_name" varchar,
  	"source_meta" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_video" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_video_locales" (
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"video_id" integer,
  	"poster_id" integer,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_lessons_blocks_info_cards_items_icon",
  	"mark_text" varchar,
  	"accent" "enum_lessons_blocks_info_cards_items_accent" DEFAULT 'blue' NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_cards_items_locales" (
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"layout" "enum_lessons_blocks_info_cards_layout" DEFAULT 'cards' NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_info_columns_columns_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_columns_columns_items_locales" (
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_columns_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon" "enum_lessons_blocks_info_columns_columns_icon" DEFAULT 'calendar' NOT NULL,
  	"accent" "enum_lessons_blocks_info_columns_columns_accent" DEFAULT 'blue' NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_columns_columns_locales" (
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_info_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_fact_table_rows" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"highlight" boolean
  );
  
  CREATE TABLE "lessons_blocks_fact_table_rows_locales" (
  	"range" varchar NOT NULL,
  	"who" varchar NOT NULL,
  	"note" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_fact_table" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_checklist_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_checklist_items_locales" (
  	"text" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_checklist" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_note" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tone" "enum_lessons_blocks_note_tone" DEFAULT 'tip' NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_note_locales" (
  	"text" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_content" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"topic" varchar NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_content_locales" (
  	"title" varchar NOT NULL,
  	"intro" varchar,
  	"source" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_single_choice_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"correct" boolean
  );
  
  CREATE TABLE "lessons_blocks_single_choice_options_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_single_choice" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_single_choice_locales" (
  	"prompt" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_true_false" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"correct" "enum_lessons_blocks_true_false_correct" DEFAULT 'isTrue' NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_true_false_locales" (
  	"statement" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_match_pairs_pairs" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_match_pairs_pairs_locales" (
  	"left" varchar NOT NULL,
  	"right" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_match_pairs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_match_pairs_locales" (
  	"prompt" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_sort_groups_groups_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_sort_groups_groups_items_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_sort_groups_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_sort_groups_groups_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_sort_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_sort_groups_locales" (
  	"prompt" varchar NOT NULL,
  	"hint" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_recap_choice_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"correct" boolean
  );
  
  CREATE TABLE "lessons_blocks_recap_choice_options_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_recap_choice" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"review_topic" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_recap_choice_locales" (
  	"prompt" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_recap_true_false" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"correct" "enum_lessons_blocks_recap_true_false_correct" DEFAULT 'isTrue' NOT NULL,
  	"review_topic" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_recap_true_false_locales" (
  	"statement" varchar NOT NULL,
  	"explanation" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons_blocks_recap" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_unlocked" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"due_in_days" numeric NOT NULL
  );
  
  CREATE TABLE "lessons_unlocked_locales" (
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "lessons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"minutes" numeric DEFAULT 5 NOT NULL,
  	"xp_per_correct" numeric DEFAULT 5 NOT NULL,
  	"xp_for_completion" numeric DEFAULT 10 NOT NULL,
  	"skippable" boolean,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "lessons_locales" (
  	"title" varchar NOT NULL,
  	"unit" varchar NOT NULL,
  	"disclaimer" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lessons_id" integer;
  ALTER TABLE "lessons_blocks_overview_phases" ADD CONSTRAINT "lessons_blocks_overview_phases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_overview"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_overview_phases_locales" ADD CONSTRAINT "lessons_blocks_overview_phases_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_overview_phases"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_overview" ADD CONSTRAINT "lessons_blocks_overview_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_overview_locales" ADD CONSTRAINT "lessons_blocks_overview_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_overview"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video" ADD CONSTRAINT "lessons_blocks_video_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video_locales" ADD CONSTRAINT "lessons_blocks_video_locales_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video_locales" ADD CONSTRAINT "lessons_blocks_video_locales_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video_locales" ADD CONSTRAINT "lessons_blocks_video_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_video"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_cards_items" ADD CONSTRAINT "lessons_blocks_info_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_cards_items_locales" ADD CONSTRAINT "lessons_blocks_info_cards_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_cards_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_cards" ADD CONSTRAINT "lessons_blocks_info_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_columns_columns_items" ADD CONSTRAINT "lessons_blocks_info_columns_columns_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_columns_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_columns_columns_items_locales" ADD CONSTRAINT "lessons_blocks_info_columns_columns_items_locales_parent__fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_columns_columns_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_columns_columns" ADD CONSTRAINT "lessons_blocks_info_columns_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_columns_columns_locales" ADD CONSTRAINT "lessons_blocks_info_columns_columns_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_info_columns_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_info_columns" ADD CONSTRAINT "lessons_blocks_info_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_fact_table_rows" ADD CONSTRAINT "lessons_blocks_fact_table_rows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_fact_table"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_fact_table_rows_locales" ADD CONSTRAINT "lessons_blocks_fact_table_rows_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_fact_table_rows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_fact_table" ADD CONSTRAINT "lessons_blocks_fact_table_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_checklist_items" ADD CONSTRAINT "lessons_blocks_checklist_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_checklist"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_checklist_items_locales" ADD CONSTRAINT "lessons_blocks_checklist_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_checklist_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_checklist" ADD CONSTRAINT "lessons_blocks_checklist_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_note" ADD CONSTRAINT "lessons_blocks_note_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_note_locales" ADD CONSTRAINT "lessons_blocks_note_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_note"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_content" ADD CONSTRAINT "lessons_blocks_content_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_content_locales" ADD CONSTRAINT "lessons_blocks_content_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_single_choice_options" ADD CONSTRAINT "lessons_blocks_single_choice_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_single_choice"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_single_choice_options_locales" ADD CONSTRAINT "lessons_blocks_single_choice_options_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_single_choice_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_single_choice" ADD CONSTRAINT "lessons_blocks_single_choice_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_single_choice_locales" ADD CONSTRAINT "lessons_blocks_single_choice_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_single_choice"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_true_false" ADD CONSTRAINT "lessons_blocks_true_false_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_true_false_locales" ADD CONSTRAINT "lessons_blocks_true_false_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_true_false"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_match_pairs_pairs" ADD CONSTRAINT "lessons_blocks_match_pairs_pairs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_match_pairs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_match_pairs_pairs_locales" ADD CONSTRAINT "lessons_blocks_match_pairs_pairs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_match_pairs_pairs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_match_pairs" ADD CONSTRAINT "lessons_blocks_match_pairs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_match_pairs_locales" ADD CONSTRAINT "lessons_blocks_match_pairs_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_match_pairs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups_groups_items" ADD CONSTRAINT "lessons_blocks_sort_groups_groups_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_sort_groups_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups_groups_items_locales" ADD CONSTRAINT "lessons_blocks_sort_groups_groups_items_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_sort_groups_groups_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups_groups" ADD CONSTRAINT "lessons_blocks_sort_groups_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_sort_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups_groups_locales" ADD CONSTRAINT "lessons_blocks_sort_groups_groups_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_sort_groups_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups" ADD CONSTRAINT "lessons_blocks_sort_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_sort_groups_locales" ADD CONSTRAINT "lessons_blocks_sort_groups_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_sort_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_choice_options" ADD CONSTRAINT "lessons_blocks_recap_choice_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_recap_choice"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_choice_options_locales" ADD CONSTRAINT "lessons_blocks_recap_choice_options_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_recap_choice_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_choice" ADD CONSTRAINT "lessons_blocks_recap_choice_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_choice_locales" ADD CONSTRAINT "lessons_blocks_recap_choice_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_recap_choice"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_true_false" ADD CONSTRAINT "lessons_blocks_recap_true_false_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap_true_false_locales" ADD CONSTRAINT "lessons_blocks_recap_true_false_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_blocks_recap_true_false"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_recap" ADD CONSTRAINT "lessons_blocks_recap_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_unlocked" ADD CONSTRAINT "lessons_unlocked_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_unlocked_locales" ADD CONSTRAINT "lessons_unlocked_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons_unlocked"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_locales" ADD CONSTRAINT "lessons_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "lessons_blocks_overview_phases_order_idx" ON "lessons_blocks_overview_phases" USING btree ("_order");
  CREATE INDEX "lessons_blocks_overview_phases_parent_id_idx" ON "lessons_blocks_overview_phases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_overview_phases_locales_locale_parent_id_uniq" ON "lessons_blocks_overview_phases_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_overview_phases_locales_parent_id_idx" ON "lessons_blocks_overview_phases_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_overview_order_idx" ON "lessons_blocks_overview" USING btree ("_order");
  CREATE INDEX "lessons_blocks_overview_parent_id_idx" ON "lessons_blocks_overview" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_overview_path_idx" ON "lessons_blocks_overview" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_overview_locales_locale_parent_id_unique" ON "lessons_blocks_overview_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_overview_locales_parent_id_idx" ON "lessons_blocks_overview_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_video_order_idx" ON "lessons_blocks_video" USING btree ("_order");
  CREATE INDEX "lessons_blocks_video_parent_id_idx" ON "lessons_blocks_video" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_video_path_idx" ON "lessons_blocks_video" USING btree ("_path");
  CREATE INDEX "lessons_blocks_video_video_idx" ON "lessons_blocks_video_locales" USING btree ("video_id","_locale");
  CREATE INDEX "lessons_blocks_video_poster_idx" ON "lessons_blocks_video_locales" USING btree ("poster_id","_locale");
  CREATE UNIQUE INDEX "lessons_blocks_video_locales_locale_parent_id_unique" ON "lessons_blocks_video_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_video_locales_parent_id_idx" ON "lessons_blocks_video_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_cards_items_order_idx" ON "lessons_blocks_info_cards_items" USING btree ("_order");
  CREATE INDEX "lessons_blocks_info_cards_items_parent_id_idx" ON "lessons_blocks_info_cards_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_info_cards_items_locales_locale_parent_id_uni" ON "lessons_blocks_info_cards_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_info_cards_items_locales_parent_id_idx" ON "lessons_blocks_info_cards_items_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_cards_order_idx" ON "lessons_blocks_info_cards" USING btree ("_order");
  CREATE INDEX "lessons_blocks_info_cards_parent_id_idx" ON "lessons_blocks_info_cards" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_cards_path_idx" ON "lessons_blocks_info_cards" USING btree ("_path");
  CREATE INDEX "lessons_blocks_info_columns_columns_items_order_idx" ON "lessons_blocks_info_columns_columns_items" USING btree ("_order");
  CREATE INDEX "lessons_blocks_info_columns_columns_items_parent_id_idx" ON "lessons_blocks_info_columns_columns_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_info_columns_columns_items_locales_locale_par" ON "lessons_blocks_info_columns_columns_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_info_columns_columns_items_locales_parent_idx" ON "lessons_blocks_info_columns_columns_items_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_columns_columns_order_idx" ON "lessons_blocks_info_columns_columns" USING btree ("_order");
  CREATE INDEX "lessons_blocks_info_columns_columns_parent_id_idx" ON "lessons_blocks_info_columns_columns" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_info_columns_columns_locales_locale_parent_id" ON "lessons_blocks_info_columns_columns_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_info_columns_columns_locales_parent_id_idx" ON "lessons_blocks_info_columns_columns_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_columns_order_idx" ON "lessons_blocks_info_columns" USING btree ("_order");
  CREATE INDEX "lessons_blocks_info_columns_parent_id_idx" ON "lessons_blocks_info_columns" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_info_columns_path_idx" ON "lessons_blocks_info_columns" USING btree ("_path");
  CREATE INDEX "lessons_blocks_fact_table_rows_order_idx" ON "lessons_blocks_fact_table_rows" USING btree ("_order");
  CREATE INDEX "lessons_blocks_fact_table_rows_parent_id_idx" ON "lessons_blocks_fact_table_rows" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_fact_table_rows_locales_locale_parent_id_uniq" ON "lessons_blocks_fact_table_rows_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_fact_table_rows_locales_parent_id_idx" ON "lessons_blocks_fact_table_rows_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_fact_table_order_idx" ON "lessons_blocks_fact_table" USING btree ("_order");
  CREATE INDEX "lessons_blocks_fact_table_parent_id_idx" ON "lessons_blocks_fact_table" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_fact_table_path_idx" ON "lessons_blocks_fact_table" USING btree ("_path");
  CREATE INDEX "lessons_blocks_checklist_items_order_idx" ON "lessons_blocks_checklist_items" USING btree ("_order");
  CREATE INDEX "lessons_blocks_checklist_items_parent_id_idx" ON "lessons_blocks_checklist_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_checklist_items_locales_locale_parent_id_uniq" ON "lessons_blocks_checklist_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_checklist_items_locales_parent_id_idx" ON "lessons_blocks_checklist_items_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_checklist_order_idx" ON "lessons_blocks_checklist" USING btree ("_order");
  CREATE INDEX "lessons_blocks_checklist_parent_id_idx" ON "lessons_blocks_checklist" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_checklist_path_idx" ON "lessons_blocks_checklist" USING btree ("_path");
  CREATE INDEX "lessons_blocks_note_order_idx" ON "lessons_blocks_note" USING btree ("_order");
  CREATE INDEX "lessons_blocks_note_parent_id_idx" ON "lessons_blocks_note" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_note_path_idx" ON "lessons_blocks_note" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_note_locales_locale_parent_id_unique" ON "lessons_blocks_note_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_note_locales_parent_id_idx" ON "lessons_blocks_note_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_content_order_idx" ON "lessons_blocks_content" USING btree ("_order");
  CREATE INDEX "lessons_blocks_content_parent_id_idx" ON "lessons_blocks_content" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_content_path_idx" ON "lessons_blocks_content" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_content_locales_locale_parent_id_unique" ON "lessons_blocks_content_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_content_locales_parent_id_idx" ON "lessons_blocks_content_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_single_choice_options_order_idx" ON "lessons_blocks_single_choice_options" USING btree ("_order");
  CREATE INDEX "lessons_blocks_single_choice_options_parent_id_idx" ON "lessons_blocks_single_choice_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_single_choice_options_locales_locale_parent_i" ON "lessons_blocks_single_choice_options_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_single_choice_options_locales_parent_id_idx" ON "lessons_blocks_single_choice_options_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_single_choice_order_idx" ON "lessons_blocks_single_choice" USING btree ("_order");
  CREATE INDEX "lessons_blocks_single_choice_parent_id_idx" ON "lessons_blocks_single_choice" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_single_choice_path_idx" ON "lessons_blocks_single_choice" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_single_choice_locales_locale_parent_id_unique" ON "lessons_blocks_single_choice_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_single_choice_locales_parent_id_idx" ON "lessons_blocks_single_choice_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_true_false_order_idx" ON "lessons_blocks_true_false" USING btree ("_order");
  CREATE INDEX "lessons_blocks_true_false_parent_id_idx" ON "lessons_blocks_true_false" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_true_false_path_idx" ON "lessons_blocks_true_false" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_true_false_locales_locale_parent_id_unique" ON "lessons_blocks_true_false_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_true_false_locales_parent_id_idx" ON "lessons_blocks_true_false_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_match_pairs_pairs_order_idx" ON "lessons_blocks_match_pairs_pairs" USING btree ("_order");
  CREATE INDEX "lessons_blocks_match_pairs_pairs_parent_id_idx" ON "lessons_blocks_match_pairs_pairs" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_match_pairs_pairs_locales_locale_parent_id_un" ON "lessons_blocks_match_pairs_pairs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_match_pairs_pairs_locales_parent_id_idx" ON "lessons_blocks_match_pairs_pairs_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_match_pairs_order_idx" ON "lessons_blocks_match_pairs" USING btree ("_order");
  CREATE INDEX "lessons_blocks_match_pairs_parent_id_idx" ON "lessons_blocks_match_pairs" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_match_pairs_path_idx" ON "lessons_blocks_match_pairs" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_match_pairs_locales_locale_parent_id_unique" ON "lessons_blocks_match_pairs_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_match_pairs_locales_parent_id_idx" ON "lessons_blocks_match_pairs_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_groups_items_order_idx" ON "lessons_blocks_sort_groups_groups_items" USING btree ("_order");
  CREATE INDEX "lessons_blocks_sort_groups_groups_items_parent_id_idx" ON "lessons_blocks_sort_groups_groups_items" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_sort_groups_groups_items_locales_locale_paren" ON "lessons_blocks_sort_groups_groups_items_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_groups_items_locales_parent_i_idx" ON "lessons_blocks_sort_groups_groups_items_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_groups_order_idx" ON "lessons_blocks_sort_groups_groups" USING btree ("_order");
  CREATE INDEX "lessons_blocks_sort_groups_groups_parent_id_idx" ON "lessons_blocks_sort_groups_groups" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_sort_groups_groups_locales_locale_parent_id_u" ON "lessons_blocks_sort_groups_groups_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_groups_locales_parent_id_idx" ON "lessons_blocks_sort_groups_groups_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_order_idx" ON "lessons_blocks_sort_groups" USING btree ("_order");
  CREATE INDEX "lessons_blocks_sort_groups_parent_id_idx" ON "lessons_blocks_sort_groups" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_path_idx" ON "lessons_blocks_sort_groups" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_sort_groups_locales_locale_parent_id_unique" ON "lessons_blocks_sort_groups_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_sort_groups_locales_parent_id_idx" ON "lessons_blocks_sort_groups_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_choice_options_order_idx" ON "lessons_blocks_recap_choice_options" USING btree ("_order");
  CREATE INDEX "lessons_blocks_recap_choice_options_parent_id_idx" ON "lessons_blocks_recap_choice_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_blocks_recap_choice_options_locales_locale_parent_id" ON "lessons_blocks_recap_choice_options_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_recap_choice_options_locales_parent_id_idx" ON "lessons_blocks_recap_choice_options_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_choice_order_idx" ON "lessons_blocks_recap_choice" USING btree ("_order");
  CREATE INDEX "lessons_blocks_recap_choice_parent_id_idx" ON "lessons_blocks_recap_choice" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_choice_path_idx" ON "lessons_blocks_recap_choice" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_recap_choice_locales_locale_parent_id_unique" ON "lessons_blocks_recap_choice_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_recap_choice_locales_parent_id_idx" ON "lessons_blocks_recap_choice_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_true_false_order_idx" ON "lessons_blocks_recap_true_false" USING btree ("_order");
  CREATE INDEX "lessons_blocks_recap_true_false_parent_id_idx" ON "lessons_blocks_recap_true_false" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_true_false_path_idx" ON "lessons_blocks_recap_true_false" USING btree ("_path");
  CREATE UNIQUE INDEX "lessons_blocks_recap_true_false_locales_locale_parent_id_uni" ON "lessons_blocks_recap_true_false_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_blocks_recap_true_false_locales_parent_id_idx" ON "lessons_blocks_recap_true_false_locales" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_order_idx" ON "lessons_blocks_recap" USING btree ("_order");
  CREATE INDEX "lessons_blocks_recap_parent_id_idx" ON "lessons_blocks_recap" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_recap_path_idx" ON "lessons_blocks_recap" USING btree ("_path");
  CREATE INDEX "lessons_unlocked_order_idx" ON "lessons_unlocked" USING btree ("_order");
  CREATE INDEX "lessons_unlocked_parent_id_idx" ON "lessons_unlocked" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_unlocked_locales_locale_parent_id_unique" ON "lessons_unlocked_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_unlocked_locales_parent_id_idx" ON "lessons_unlocked_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "lessons_slug_idx" ON "lessons" USING btree ("slug");
  CREATE INDEX "lessons_updated_at_idx" ON "lessons" USING btree ("updated_at");
  CREATE INDEX "lessons_created_at_idx" ON "lessons" USING btree ("created_at");
  CREATE UNIQUE INDEX "lessons_locales_locale_parent_id_unique" ON "lessons_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "lessons_locales_parent_id_idx" ON "lessons_locales" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_lessons_id_idx" ON "payload_locked_documents_rels" USING btree ("lessons_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lessons_blocks_overview_phases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_overview_phases_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_overview" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_overview_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_video" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_video_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_cards_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_cards_items_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_columns_columns_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_columns_columns_items_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_columns_columns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_columns_columns_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_info_columns" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_fact_table_rows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_fact_table_rows_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_fact_table" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_checklist_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_checklist_items_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_checklist" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_note" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_note_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_content" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_content_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_single_choice_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_single_choice_options_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_single_choice" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_single_choice_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_true_false" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_true_false_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_match_pairs_pairs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_match_pairs_pairs_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_match_pairs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_match_pairs_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups_groups_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups_groups_items_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups_groups_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_sort_groups_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_choice_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_choice_options_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_choice" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_choice_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_true_false" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap_true_false_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_recap" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_unlocked" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_unlocked_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "lessons_blocks_overview_phases" CASCADE;
  DROP TABLE "lessons_blocks_overview_phases_locales" CASCADE;
  DROP TABLE "lessons_blocks_overview" CASCADE;
  DROP TABLE "lessons_blocks_overview_locales" CASCADE;
  DROP TABLE "lessons_blocks_video" CASCADE;
  DROP TABLE "lessons_blocks_video_locales" CASCADE;
  DROP TABLE "lessons_blocks_info_cards_items" CASCADE;
  DROP TABLE "lessons_blocks_info_cards_items_locales" CASCADE;
  DROP TABLE "lessons_blocks_info_cards" CASCADE;
  DROP TABLE "lessons_blocks_info_columns_columns_items" CASCADE;
  DROP TABLE "lessons_blocks_info_columns_columns_items_locales" CASCADE;
  DROP TABLE "lessons_blocks_info_columns_columns" CASCADE;
  DROP TABLE "lessons_blocks_info_columns_columns_locales" CASCADE;
  DROP TABLE "lessons_blocks_info_columns" CASCADE;
  DROP TABLE "lessons_blocks_fact_table_rows" CASCADE;
  DROP TABLE "lessons_blocks_fact_table_rows_locales" CASCADE;
  DROP TABLE "lessons_blocks_fact_table" CASCADE;
  DROP TABLE "lessons_blocks_checklist_items" CASCADE;
  DROP TABLE "lessons_blocks_checklist_items_locales" CASCADE;
  DROP TABLE "lessons_blocks_checklist" CASCADE;
  DROP TABLE "lessons_blocks_note" CASCADE;
  DROP TABLE "lessons_blocks_note_locales" CASCADE;
  DROP TABLE "lessons_blocks_content" CASCADE;
  DROP TABLE "lessons_blocks_content_locales" CASCADE;
  DROP TABLE "lessons_blocks_single_choice_options" CASCADE;
  DROP TABLE "lessons_blocks_single_choice_options_locales" CASCADE;
  DROP TABLE "lessons_blocks_single_choice" CASCADE;
  DROP TABLE "lessons_blocks_single_choice_locales" CASCADE;
  DROP TABLE "lessons_blocks_true_false" CASCADE;
  DROP TABLE "lessons_blocks_true_false_locales" CASCADE;
  DROP TABLE "lessons_blocks_match_pairs_pairs" CASCADE;
  DROP TABLE "lessons_blocks_match_pairs_pairs_locales" CASCADE;
  DROP TABLE "lessons_blocks_match_pairs" CASCADE;
  DROP TABLE "lessons_blocks_match_pairs_locales" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups_groups_items" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups_groups_items_locales" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups_groups" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups_groups_locales" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups" CASCADE;
  DROP TABLE "lessons_blocks_sort_groups_locales" CASCADE;
  DROP TABLE "lessons_blocks_recap_choice_options" CASCADE;
  DROP TABLE "lessons_blocks_recap_choice_options_locales" CASCADE;
  DROP TABLE "lessons_blocks_recap_choice" CASCADE;
  DROP TABLE "lessons_blocks_recap_choice_locales" CASCADE;
  DROP TABLE "lessons_blocks_recap_true_false" CASCADE;
  DROP TABLE "lessons_blocks_recap_true_false_locales" CASCADE;
  DROP TABLE "lessons_blocks_recap" CASCADE;
  DROP TABLE "lessons_unlocked" CASCADE;
  DROP TABLE "lessons_unlocked_locales" CASCADE;
  DROP TABLE "lessons" CASCADE;
  DROP TABLE "lessons_locales" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_lessons_fk";
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_lessons_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lessons_id";
  DROP TYPE "public"."enum_lessons_blocks_overview_phases_icon";
  DROP TYPE "public"."enum_lessons_blocks_overview_phases_accent";
  DROP TYPE "public"."enum_lessons_blocks_info_cards_items_icon";
  DROP TYPE "public"."enum_lessons_blocks_info_cards_items_accent";
  DROP TYPE "public"."enum_lessons_blocks_info_cards_layout";
  DROP TYPE "public"."enum_lessons_blocks_info_columns_columns_icon";
  DROP TYPE "public"."enum_lessons_blocks_info_columns_columns_accent";
  DROP TYPE "public"."enum_lessons_blocks_note_tone";
  DROP TYPE "public"."enum_lessons_blocks_true_false_correct";
  DROP TYPE "public"."enum_lessons_blocks_recap_true_false_correct";`)
}
