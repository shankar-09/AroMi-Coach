import { db } from "./db";
import { users, wellnessPlans, habitLogs, featureUsage, subscriptions,
  type User, type InsertUser, type WellnessPlan, type InsertWellnessPlan,
  type HabitLog, type InsertHabitLog, type FeatureUsage, type Subscription
} from "@shared/schema";
import { eq, and, gte, desc } from "drizzle-orm";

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

  // Habits - extra
  getHabitStreak(userId: number): Promise<number>;

  // Usage & Subscriptions
  getFeatureUsageCount(userId: number, feature: string): Promise<number>;
  incrementFeatureUsage(userId: number, feature: string): Promise<void>;
  hasActiveAccess(userId: number, feature: string): Promise<boolean>;
  createSubscription(userId: number, type: string, feature: string | null, utrId: string, amountInr: number, validUntil: Date): Promise<Subscription>;
  getUserUsageMap(userId: number): Promise<Record<string, number>>;
  isUtrAlreadyUsed(utrId: string): Promise<boolean>;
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
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const fromDate = sevenDaysAgo.toISOString().split('T')[0];
    return db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.userId, userId), gte(habitLogs.date, fromDate)))
      .orderBy(habitLogs.date);
  }

  async getHabitStreak(userId: number): Promise<number> {
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
    const fromDate = sixtyDaysAgo.toISOString().split('T')[0];
    const logs = await db
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.userId, userId), gte(habitLogs.date, fromDate)))
      .orderBy(desc(habitLogs.date));

    const activeDates = new Set(
      logs
        .filter(l => l.waterIntake > 0 || l.sleepHours > 0 || l.exerciseMinutes > 0)
        .map(l => l.date)
    );

    let streak = 0;
    const today = new Date();
    for (let i = 0; i <= 60; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (activeDates.has(dateStr)) {
        streak++;
      } else {
        if (i === 0) continue;
        break;
      }
    }
    return streak;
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

  private today(): string {
    return new Date().toISOString().split("T")[0]; // YYYY-MM-DD in UTC
  }

  async getFeatureUsageCount(userId: number, feature: string): Promise<number> {
    const today = this.today();
    const [row] = await db
      .select()
      .from(featureUsage)
      .where(and(
        eq(featureUsage.userId, userId),
        eq(featureUsage.feature, feature),
        eq(featureUsage.date, today),
      ));
    return row?.count ?? 0;
  }

  async incrementFeatureUsage(userId: number, feature: string): Promise<void> {
    const today = this.today();
    const existing = await db
      .select()
      .from(featureUsage)
      .where(and(
        eq(featureUsage.userId, userId),
        eq(featureUsage.feature, feature),
        eq(featureUsage.date, today),
      ));
    if (existing.length > 0) {
      await db
        .update(featureUsage)
        .set({ count: existing[0].count + 1 })
        .where(eq(featureUsage.id, existing[0].id));
    } else {
      await db.insert(featureUsage).values({ userId, feature, date: today, count: 1 });
    }
  }

  async hasActiveAccess(userId: number, feature: string): Promise<boolean> {
    const now = new Date();
    const rows = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), gte(subscriptions.validUntil, now)));
    // ultra covers everything; daily covers specific feature
    return rows.some(r => r.type === 'ultra' || (r.type === 'daily' && r.feature === feature));
  }

  async createSubscription(userId: number, type: string, feature: string | null, utrId: string, amountInr: number, validUntil: Date): Promise<Subscription> {
    const [sub] = await db
      .insert(subscriptions)
      .values({ userId, type, feature, utrId, amountInr, validUntil })
      .returning();
    return sub;
  }

  async getUserUsageMap(userId: number): Promise<Record<string, number>> {
    const today = this.today();
    const rows = await db
      .select()
      .from(featureUsage)
      .where(and(eq(featureUsage.userId, userId), eq(featureUsage.date, today)));
    const map: Record<string, number> = {};
    rows.forEach(r => { map[r.feature] = r.count; });
    return map;
  }

  async isUtrAlreadyUsed(utrId: string): Promise<boolean> {
    const rows = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.utrId, utrId));
    return rows.length > 0;
  }
}

export const storage = new DatabaseStorage();
