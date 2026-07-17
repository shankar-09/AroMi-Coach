import { pgTable, text, serial, integer, timestamp, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
});

export const wellnessPlans = pgTable("wellness_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  age: integer("age").notNull(),
  weight: integer("weight").notNull(),
  sleepHours: integer("sleep_hours").notNull(),
  exerciseLevel: text("exercise_level").notNull(),
  stressLevel: text("stress_level").notNull(),
  healthGoal: text("health_goal").notNull(),
  planData: jsonb("plan_data").notNull(),
  shareId: text("share_id").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const habitLogs = pgTable("habit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  waterIntake: integer("water_intake").notNull().default(0),
  sleepHours: integer("sleep_hours").notNull().default(0),
  exerciseMinutes: integer("exercise_minutes").notNull().default(0),
});

export const featureUsage = pgTable("feature_usage", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  feature: text("feature").notNull(), // plan | chat | food_scanner | blood_pressure | barcode
  date: text("date").notNull().default(""), // YYYY-MM-DD — resets each calendar day
  count: integer("count").notNull().default(0),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // 'daily' | 'ultra'
  feature: text("feature"), // null = all features (ultra); feature name for daily
  utrId: text("utr_id").notNull(),
  amountInr: integer("amount_inr").notNull(),
  validUntil: timestamp("valid_until").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertWellnessPlanSchema = createInsertSchema(wellnessPlans).omit({ id: true, planData: true, shareId: true, createdAt: true });
export const insertHabitLogSchema = createInsertSchema(habitLogs).omit({ id: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type WellnessPlan = typeof wellnessPlans.$inferSelect;
export type InsertWellnessPlan = z.infer<typeof insertWellnessPlanSchema>;
export type HabitLog = typeof habitLogs.$inferSelect;
export type InsertHabitLog = z.infer<typeof insertHabitLogSchema>;
export type FeatureUsage = typeof featureUsage.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;