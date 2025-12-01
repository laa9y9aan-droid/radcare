import { pgTable, text, serial, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  gender: text("gender"),
  cancerType: text("cancer_type"),
  fullName: text("full_name"),
  dateOfBirth: text("date_of_birth"),
  totalSessions: integer("total_sessions"),
  remainingSessions: integer("remaining_sessions"),
  medicalRecordNumber: text("medical_record_number"),
  idNumber: text("id_number"),
  role: text("role").default("patient"),
  employeeNumber: text("employee_number"),
});

export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  language: text("language").notNull().default("en"),
  selectedAreaId: text("selected_area_id"),
  currentStage: integer("current_stage").notNull().default(1),
});

export const reminders = pgTable("reminders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  titleAr: text("title_ar").notNull(),
  location: text("location"),
  locationAr: text("location_ar"),
  datetime: text("datetime"),
  datetimeAr: text("datetime_ar"),
  instructions: text("instructions"),
  instructionsAr: text("instructions_ar"),
  schedule: text("schedule"),
  scheduleAr: text("schedule_ar"),
  type: text("type").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  gender: true,
  cancerType: true,
  fullName: true,
  dateOfBirth: true,
  totalSessions: true,
  remainingSessions: true,
  medicalRecordNumber: true,
  idNumber: true,
  role: true,
  employeeNumber: true,
});

export const insertUserPreferenceSchema = createInsertSchema(userPreferences).pick({
  userId: true,
  language: true,
  selectedAreaId: true,
  currentStage: true,
});

export const insertReminderSchema = createInsertSchema(reminders).pick({
  userId: true,
  title: true,
  titleAr: true,
  location: true,
  locationAr: true,
  datetime: true,
  datetimeAr: true,
  instructions: true,
  instructionsAr: true,
  schedule: true,
  scheduleAr: true,
  type: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertUserPreference = z.infer<typeof insertUserPreferenceSchema>;
export type UserPreference = typeof userPreferences.$inferSelect;

export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type Reminder = typeof reminders.$inferSelect;
