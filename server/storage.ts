import { db } from "./db";
import { users, wellnessPlans, habitLogs, type User, type InsertUser, type WellnessPlan, type InsertWellnessPlan, type HabitLog, type InsertHabitLog } from "@shared/schema";
import { eq, and, gte } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Wellness Plan
  createWellnessPlan(plan: InsertWellnessPlan, planData: any, shareId: string): Promise<WellnessPlan>;
  getLatestWellnessPlan(userId: number): Promise<WellnessPlan | undefined>;
  getWellnessPlanByShareId(shareId: string): Promise<WellnessPlan | undefined>;

  // Habits
  getHabitLog(userId: number, date: string): Promise<HabitLog | undefined>;
  updateHabitLog(userId: number, date: string, log: Partial<InsertHabitLog>): Promise<HabitLog>;
  getWeeklyHabitLogs(userId: number): Promise<HabitLog[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createWellnessPlan(plan: InsertWellnessPlan, planData: any, shareId: string): Promise<WellnessPlan> {
    const [createdPlan] = await db
      .insert(wellnessPlans)
      .values({ ...plan, planData, shareId })
      .returning();
    return createdPlan;
  }

  async getLatestWellnessPlan(userId: number): Promise<WellnessPlan | undefined> {
    const plans = await db
      .select()
      .from(wellnessPlans)
      .where(eq(wellnessPlans.userId, userId))
      .orderBy(wellnessPlans.createdAt);
    return plans.length > 0 ? plans[plans.length - 1] : undefined;
  }

  async getWellnessPlanByShareId(shareId: string): Promise<WellnessPlan | undefined> {
    const [plan] = await db.select().from(wellnessPlans).where(eq(wellnessPlans.shareId, shareId));
    return plan;
  }

  async getHabitLog(userId: number, date: string): Promise<HabitLog | undefined> {
    const [log] = await db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.userId, userId), eq(habitLogs.date, date)));
    return log;
  }

  async getWeeklyHabitLogs(userId: number): Promise<HabitLog[]> {
    // Last 7 days inclusive of today
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const fromDate = sevenDaysAgo.toISOString().split('T')[0];
    return db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.userId, userId), gte(habitLogs.date, fromDate)))
      .orderBy(habitLogs.date);
  }

  async updateHabitLog(userId: number, date: string, log: Partial<InsertHabitLog>): Promise<HabitLog> {
    const existing = await this.getHabitLog(userId, date);
    if (existing) {
      const [updated] = await db
        .update(habitLogs)
        .set(log)
        .where(eq(habitLogs.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(habitLogs)
        .values({ userId, date, ...log })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();