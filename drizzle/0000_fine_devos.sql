CREATE TABLE "academic_exams" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"subjectId" integer NOT NULL,
	"title" varchar(180) NOT NULL,
	"scheduledFor" timestamp NOT NULL,
	"status" varchar(20) DEFAULT 'planned' NOT NULL,
	"notes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academic_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"college" varchar(180) NOT NULL,
	"department" varchar(180) NOT NULL,
	"academicYear" varchar(80) NOT NULL,
	"semester" varchar(80) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academic_terms" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"title" varchar(120) NOT NULL,
	"startsAt" timestamp NOT NULL,
	"endsAt" timestamp NOT NULL,
	"isCurrent" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "achievement_shares" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"achievementId" varchar(80) NOT NULL,
	"visibility" varchar(11) DEFAULT 'private' NOT NULL,
	"shareToken" varchar(64),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "achievement_shares_shareToken_unique" UNIQUE("shareToken")
);
--> statement-breakpoint
CREATE TABLE "business_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actorUserId" integer NOT NULL,
	"action" varchar(80) NOT NULL,
	"targetType" varchar(80) NOT NULL,
	"targetId" integer,
	"metadata" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_discounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(40) NOT NULL,
	"name" varchar(120) NOT NULL,
	"discountType" varchar(11) NOT NULL,
	"value" integer NOT NULL,
	"startsAt" timestamp NOT NULL,
	"endsAt" timestamp NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdBy" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_discounts_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "business_payment_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" varchar(17) NOT NULL,
	"displayName" varchar(80) NOT NULL,
	"accountNumber" varchar(32) NOT NULL,
	"isEnabled" boolean DEFAULT false NOT NULL,
	"notes" varchar(240),
	"updatedBy" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_payment_methods_provider_unique" UNIQUE("provider")
);
--> statement-breakpoint
CREATE TABLE "business_plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	"description" varchar(240),
	"priceCents" integer DEFAULT 0 NOT NULL,
	"currency" varchar(3) DEFAULT 'EGP' NOT NULL,
	"durationDays" integer DEFAULT 30 NOT NULL,
	"kind" varchar(16) DEFAULT 'individual' NOT NULL,
	"seatLimit" integer DEFAULT 1 NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "business_plans_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "canvas_cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"content" text,
	"cardType" varchar(20) DEFAULT 'note' NOT NULL,
	"color" varchar(20) DEFAULT 'cream' NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_field_overrides" (
	"id" serial PRIMARY KEY NOT NULL,
	"pageKey" varchar(64) NOT NULL,
	"fieldKey" varchar(120) NOT NULL,
	"value" text,
	"visible" boolean DEFAULT true NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_page_seo" (
	"id" serial PRIMARY KEY NOT NULL,
	"pageKey" varchar(64) NOT NULL,
	"title" varchar(180) NOT NULL,
	"description" varchar(360) NOT NULL,
	"keywords" varchar(360) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cms_page_seo_pageKey_unique" UNIQUE("pageKey")
);
--> statement-breakpoint
CREATE TABLE "cms_page_views" (
	"id" serial PRIMARY KEY NOT NULL,
	"path" varchar(240) NOT NULL,
	"visitorId" varchar(64) NOT NULL,
	"referrer" varchar(320),
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"title" varchar(220) NOT NULL,
	"dateKey" varchar(10) NOT NULL,
	"prayerAnchor" varchar(20) DEFAULT 'anytime' NOT NULL,
	"isDone" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_worship" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"dateKey" varchar(10) NOT NULL,
	"fajrDone" boolean DEFAULT false NOT NULL,
	"dhuhrDone" boolean DEFAULT false NOT NULL,
	"asrDone" boolean DEFAULT false NOT NULL,
	"maghribDone" boolean DEFAULT false NOT NULL,
	"ishaDone" boolean DEFAULT false NOT NULL,
	"wirdPages" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favorite_sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"subjectId" integer,
	"name" varchar(160) NOT NULL,
	"sourceType" varchar(30) NOT NULL,
	"url" varchar(700) NOT NULL,
	"openCount" integer DEFAULT 0 NOT NULL,
	"lastOpenedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "focus_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"subjectId" integer,
	"subjectItemId" integer,
	"activityType" varchar(30) DEFAULT 'study' NOT NULL,
	"goal" varchar(220) NOT NULL,
	"durationMinutes" integer NOT NULL,
	"completedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"focusEnabled" boolean DEFAULT false NOT NULL,
	"focusTime" varchar(5),
	"prayerEnabled" boolean DEFAULT false NOT NULL,
	"prayerMinutesBefore" integer DEFAULT 10 NOT NULL,
	"locationCity" varchar(120),
	"locationCountry" varchar(120),
	"timezone" varchar(80) DEFAULT 'Africa/Cairo' NOT NULL,
	"schedule_cron_task_uid" varchar(65),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"organizationId" integer NOT NULL,
	"userId" integer NOT NULL,
	"role" varchar(10) DEFAULT 'member' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(160) NOT NULL,
	"ownerUserId" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quran_wird_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"mode" varchar(9) DEFAULT 'surah' NOT NULL,
	"targetNumber" integer DEFAULT 1 NOT NULL,
	"reciter" varchar(12) DEFAULT 'minshawi' NOT NULL,
	"openMushaf" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminder_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"preferenceId" integer NOT NULL,
	"kind" varchar(30) NOT NULL,
	"title" varchar(180) NOT NULL,
	"content" text NOT NULL,
	"dedupeKey" varchar(180) NOT NULL,
	"scheduledFor" timestamp NOT NULL,
	"seenAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_events_dedupeKey_unique" UNIQUE("dedupeKey")
);
--> statement-breakpoint
CREATE TABLE "rest_selections" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"activityKey" varchar(50) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room_notification_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"sessionId" integer,
	"recipientId" integer NOT NULL,
	"kind" varchar(19) NOT NULL,
	"title" varchar(180) NOT NULL,
	"content" text NOT NULL,
	"dedupeKey" varchar(180) NOT NULL,
	"seenAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "room_notification_events_dedupeKey_unique" UNIQUE("dedupeKey")
);
--> statement-breakpoint
CREATE TABLE "study_room_board_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"title" varchar(160) NOT NULL,
	"kind" varchar(11) DEFAULT 'lecture' NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"blocksJson" text NOT NULL,
	"updatedBy" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_room_board_presence" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"userId" integer NOT NULL,
	"pageId" integer,
	"seenAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_room_goals" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"createdBy" integer NOT NULL,
	"title" varchar(220) NOT NULL,
	"dueAt" timestamp,
	"isDone" boolean DEFAULT false NOT NULL,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_room_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"userId" integer NOT NULL,
	"role" varchar(10) DEFAULT 'member' NOT NULL,
	"joinedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_room_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"roomId" integer NOT NULL,
	"createdBy" integer NOT NULL,
	"goal" varchar(220) NOT NULL,
	"activityType" varchar(30) DEFAULT 'study' NOT NULL,
	"meetingNotes" text,
	"durationSeconds" integer NOT NULL,
	"elapsedSeconds" integer DEFAULT 0 NOT NULL,
	"status" varchar(13) DEFAULT 'paused' NOT NULL,
	"startedAt" timestamp,
	"completedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_rooms" (
	"id" serial PRIMARY KEY NOT NULL,
	"ownerId" integer NOT NULL,
	"subjectId" integer NOT NULL,
	"roomType" varchar(12) DEFAULT 'course' NOT NULL,
	"title" varchar(160) NOT NULL,
	"goal" varchar(220) NOT NULL,
	"inviteCode" varchar(16) NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "study_rooms_inviteCode_unique" UNIQUE("inviteCode")
);
--> statement-breakpoint
CREATE TABLE "subject_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"subjectId" integer NOT NULL,
	"title" varchar(180) NOT NULL,
	"itemType" varchar(20) NOT NULL,
	"status" varchar(20) DEFAULT 'planned' NOT NULL,
	"targetMinutes" integer DEFAULT 120 NOT NULL,
	"scheduledFor" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"termId" integer,
	"title" varchar(160) NOT NULL,
	"color" varchar(20) DEFAULT '#8e607c' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"planId" integer NOT NULL,
	"discountId" integer,
	"provider" varchar(17) NOT NULL,
	"status" varchar(13) DEFAULT 'pending' NOT NULL,
	"amountCents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'EGP' NOT NULL,
	"transferReference" varchar(80) NOT NULL,
	"note" varchar(240),
	"reviewedBy" integer,
	"reviewedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_access_grants" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"planId" integer,
	"organizationId" integer,
	"source" varchar(9) DEFAULT 'grant' NOT NULL,
	"startsAt" timestamp NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"isRevoked" boolean DEFAULT false NOT NULL,
	"note" varchar(240),
	"createdBy" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"theme" varchar(9) DEFAULT 'light' NOT NULL,
	"soundEnabled" boolean DEFAULT true NOT NULL,
	"soundVolume" integer DEFAULT 70 NOT NULL,
	"primaryColor" varchar(7) DEFAULT '#8e607c' NOT NULL,
	"favoriteSheikhName" varchar(120),
	"favoriteSheikhUrl" varchar(500),
	"favoritePodcastName" varchar(120),
	"favoritePodcastUrl" varchar(500),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" varchar(9) DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	"referredByShareToken" varchar(64),
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
ALTER TABLE "academic_exams" ADD CONSTRAINT "academic_exams_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_exams" ADD CONSTRAINT "academic_exams_subject_owner_fk" FOREIGN KEY ("subjectId","userId") REFERENCES "public"."subjects"("id","userId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_profiles" ADD CONSTRAINT "academic_profiles_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic_terms" ADD CONSTRAINT "academic_terms_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievement_shares" ADD CONSTRAINT "achievement_shares_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_audit_logs" ADD CONSTRAINT "business_audit_logs_actorUserId_users_id_fk" FOREIGN KEY ("actorUserId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_discounts" ADD CONSTRAINT "business_discounts_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_payment_methods" ADD CONSTRAINT "business_payment_methods_updatedBy_users_id_fk" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "canvas_cards" ADD CONSTRAINT "canvas_cards_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_tasks" ADD CONSTRAINT "daily_tasks_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_worship" ADD CONSTRAINT "daily_worship_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorite_sources" ADD CONSTRAINT "favorite_sources_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorite_sources" ADD CONSTRAINT "favorite_sources_subjectId_subjects_id_fk" FOREIGN KEY ("subjectId") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "focus_sessions" ADD CONSTRAINT "focus_sessions_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "focus_sessions" ADD CONSTRAINT "focus_sessions_subjectId_subjects_id_fk" FOREIGN KEY ("subjectId") REFERENCES "public"."subjects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "focus_sessions" ADD CONSTRAINT "focus_sessions_subjectItemId_subject_items_id_fk" FOREIGN KEY ("subjectItemId") REFERENCES "public"."subject_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_organizationId_organizations_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_ownerUserId_users_id_fk" FOREIGN KEY ("ownerUserId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quran_wird_preferences" ADD CONSTRAINT "quran_wird_preferences_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_events" ADD CONSTRAINT "reminder_events_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_events" ADD CONSTRAINT "reminder_events_preferenceId_notification_preferences_id_fk" FOREIGN KEY ("preferenceId") REFERENCES "public"."notification_preferences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rest_selections" ADD CONSTRAINT "rest_selections_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_notification_events" ADD CONSTRAINT "room_notification_events_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_notification_events" ADD CONSTRAINT "room_notification_events_sessionId_study_room_sessions_id_fk" FOREIGN KEY ("sessionId") REFERENCES "public"."study_room_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_notification_events" ADD CONSTRAINT "room_notification_events_recipientId_users_id_fk" FOREIGN KEY ("recipientId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_board_pages" ADD CONSTRAINT "study_room_board_pages_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_board_pages" ADD CONSTRAINT "study_room_board_pages_updatedBy_users_id_fk" FOREIGN KEY ("updatedBy") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_board_presence" ADD CONSTRAINT "study_room_board_presence_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_board_presence" ADD CONSTRAINT "study_room_board_presence_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_board_presence" ADD CONSTRAINT "study_room_board_presence_pageId_study_room_board_pages_id_fk" FOREIGN KEY ("pageId") REFERENCES "public"."study_room_board_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_goals" ADD CONSTRAINT "study_room_goals_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_goals" ADD CONSTRAINT "study_room_goals_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_members" ADD CONSTRAINT "study_room_members_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_members" ADD CONSTRAINT "study_room_members_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_sessions" ADD CONSTRAINT "study_room_sessions_roomId_study_rooms_id_fk" FOREIGN KEY ("roomId") REFERENCES "public"."study_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_room_sessions" ADD CONSTRAINT "study_room_sessions_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_rooms" ADD CONSTRAINT "study_rooms_ownerId_users_id_fk" FOREIGN KEY ("ownerId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_rooms" ADD CONSTRAINT "study_rooms_subject_owner_fk" FOREIGN KEY ("subjectId","ownerId") REFERENCES "public"."subjects"("id","userId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_items" ADD CONSTRAINT "subject_items_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_items" ADD CONSTRAINT "subject_items_subject_owner_fk" FOREIGN KEY ("subjectId","userId") REFERENCES "public"."subjects"("id","userId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_term_owner_fk" FOREIGN KEY ("termId","userId") REFERENCES "public"."academic_terms"("id","userId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_orders" ADD CONSTRAINT "subscription_orders_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_orders" ADD CONSTRAINT "subscription_orders_planId_business_plans_id_fk" FOREIGN KEY ("planId") REFERENCES "public"."business_plans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_orders" ADD CONSTRAINT "subscription_orders_discountId_business_discounts_id_fk" FOREIGN KEY ("discountId") REFERENCES "public"."business_discounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_orders" ADD CONSTRAINT "subscription_orders_reviewedBy_users_id_fk" FOREIGN KEY ("reviewedBy") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_access_grants" ADD CONSTRAINT "user_access_grants_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_access_grants" ADD CONSTRAINT "user_access_grants_planId_business_plans_id_fk" FOREIGN KEY ("planId") REFERENCES "public"."business_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_access_grants" ADD CONSTRAINT "user_access_grants_organizationId_organizations_id_fk" FOREIGN KEY ("organizationId") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_access_grants" ADD CONSTRAINT "user_access_grants_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "academic_exams_subject_date_idx" ON "academic_exams" USING btree ("subjectId","scheduledFor");--> statement-breakpoint
CREATE UNIQUE INDEX "academic_profiles_user_unique" ON "academic_profiles" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "academic_terms_user_idx" ON "academic_terms" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "academic_terms_id_user_unique" ON "academic_terms" USING btree ("id","userId");--> statement-breakpoint
CREATE UNIQUE INDEX "achievement_share_user_achievement_unique" ON "achievement_shares" USING btree ("userId","achievementId");--> statement-breakpoint
CREATE INDEX "achievement_share_visibility_idx" ON "achievement_shares" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "business_audit_actor_created_idx" ON "business_audit_logs" USING btree ("actorUserId","createdAt");--> statement-breakpoint
CREATE INDEX "business_audit_target_idx" ON "business_audit_logs" USING btree ("targetType","targetId");--> statement-breakpoint
CREATE INDEX "business_discounts_active_window_idx" ON "business_discounts" USING btree ("isActive","startsAt","endsAt");--> statement-breakpoint
CREATE INDEX "business_plans_active_idx" ON "business_plans" USING btree ("isActive");--> statement-breakpoint
CREATE INDEX "canvas_cards_user_order_idx" ON "canvas_cards" USING btree ("userId","sortOrder");--> statement-breakpoint
CREATE UNIQUE INDEX "cms_field_overrides_page_field_unique" ON "cms_field_overrides" USING btree ("pageKey","fieldKey");--> statement-breakpoint
CREATE INDEX "cms_field_overrides_page_idx" ON "cms_field_overrides" USING btree ("pageKey");--> statement-breakpoint
CREATE INDEX "cms_page_views_path_idx" ON "cms_page_views" USING btree ("path");--> statement-breakpoint
CREATE INDEX "cms_page_views_visitor_idx" ON "cms_page_views" USING btree ("visitorId");--> statement-breakpoint
CREATE INDEX "cms_page_views_created_idx" ON "cms_page_views" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "daily_tasks_user_date_idx" ON "daily_tasks" USING btree ("userId","dateKey");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_worship_user_date_unique" ON "daily_worship" USING btree ("userId","dateKey");--> statement-breakpoint
CREATE INDEX "favorite_sources_user_idx" ON "favorite_sources" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "favorite_sources_subject_idx" ON "favorite_sources" USING btree ("subjectId");--> statement-breakpoint
CREATE INDEX "focus_sessions_user_completed_idx" ON "focus_sessions" USING btree ("userId","completedAt");--> statement-breakpoint
CREATE INDEX "notification_preferences_schedule_uid_idx" ON "notification_preferences" USING btree ("schedule_cron_task_uid");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_preferences_user_unique" ON "notification_preferences" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "organization_members_org_user_unique" ON "organization_members" USING btree ("organizationId","userId");--> statement-breakpoint
CREATE INDEX "organization_members_user_idx" ON "organization_members" USING btree ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "organizations_owner_unique" ON "organizations" USING btree ("ownerUserId");--> statement-breakpoint
CREATE INDEX "organizations_owner_idx" ON "organizations" USING btree ("ownerUserId");--> statement-breakpoint
CREATE UNIQUE INDEX "quran_wird_preferences_user_unique" ON "quran_wird_preferences" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "reminder_events_user_seen_idx" ON "reminder_events" USING btree ("userId","seenAt");--> statement-breakpoint
CREATE INDEX "rest_selections_user_idx" ON "rest_selections" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "room_notification_recipient_seen_idx" ON "room_notification_events" USING btree ("recipientId","seenAt");--> statement-breakpoint
CREATE INDEX "room_notification_room_idx" ON "room_notification_events" USING btree ("roomId");--> statement-breakpoint
CREATE INDEX "study_room_board_pages_room_idx" ON "study_room_board_pages" USING btree ("roomId","sortOrder");--> statement-breakpoint
CREATE UNIQUE INDEX "study_room_board_presence_room_user_unique" ON "study_room_board_presence" USING btree ("roomId","userId");--> statement-breakpoint
CREATE INDEX "study_room_board_presence_seen_idx" ON "study_room_board_presence" USING btree ("roomId","seenAt");--> statement-breakpoint
CREATE INDEX "study_room_goals_room_idx" ON "study_room_goals" USING btree ("roomId");--> statement-breakpoint
CREATE UNIQUE INDEX "study_room_members_room_user_unique" ON "study_room_members" USING btree ("roomId","userId");--> statement-breakpoint
CREATE INDEX "study_room_members_user_idx" ON "study_room_members" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "study_room_sessions_room_status_idx" ON "study_room_sessions" USING btree ("roomId","status");--> statement-breakpoint
CREATE INDEX "study_room_sessions_creator_idx" ON "study_room_sessions" USING btree ("createdBy");--> statement-breakpoint
CREATE INDEX "study_rooms_owner_idx" ON "study_rooms" USING btree ("ownerId");--> statement-breakpoint
CREATE INDEX "study_rooms_subject_idx" ON "study_rooms" USING btree ("subjectId");--> statement-breakpoint
CREATE INDEX "subject_items_subject_idx" ON "subject_items" USING btree ("subjectId");--> statement-breakpoint
CREATE INDEX "subjects_user_idx" ON "subjects" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "subjects_term_idx" ON "subjects" USING btree ("termId");--> statement-breakpoint
CREATE UNIQUE INDEX "subjects_id_user_unique" ON "subjects" USING btree ("id","userId");--> statement-breakpoint
CREATE INDEX "subscription_orders_user_status_idx" ON "subscription_orders" USING btree ("userId","status");--> statement-breakpoint
CREATE INDEX "subscription_orders_status_created_idx" ON "subscription_orders" USING btree ("status","createdAt");--> statement-breakpoint
CREATE INDEX "user_access_grants_user_expiry_idx" ON "user_access_grants" USING btree ("userId","expiresAt");--> statement-breakpoint
CREATE INDEX "user_access_grants_active_idx" ON "user_access_grants" USING btree ("isRevoked","expiresAt");--> statement-breakpoint
CREATE INDEX "user_access_grants_org_idx" ON "user_access_grants" USING btree ("organizationId");--> statement-breakpoint
CREATE UNIQUE INDEX "user_settings_user_unique" ON "user_settings" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "users_createdAt_idx" ON "users" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "users_lastSignedIn_idx" ON "users" USING btree ("lastSignedIn");--> statement-breakpoint
CREATE INDEX "users_referredByShareToken_idx" ON "users" USING btree ("referredByShareToken");