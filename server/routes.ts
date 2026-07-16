import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { randomBytes } from "crypto";
import { openai } from "./replit_integrations/audio/client";
import { Buffer } from "node:buffer";
import { textToSpeech } from "./replit_integrations/audio/client";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

const FREE_LIMIT = 5;
const PgSession = connectPgSimple(session);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const isProduction = process.env.NODE_ENV === "production";

  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "aromi-ai-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        httpOnly: true,
      },
    })
  );

  // ── Auth ────────────────────────────────────────────────────────────────
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existingUser = await storage.getUserByEmail(input.email);
      if (existingUser) return res.status(400).json({ message: "Email already exists" });
      const user = await storage.createUser(input);
      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      } else {
        console.error("Register error:", err);
        res.status(500).json({ message: "Registration failed. Please try again." });
      }
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      if (!user || user.password !== input.password) return res.status(401).json({ message: "Invalid email or password" });
      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));
      res.status(200).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Login error:", err);
      res.status(500).json({ message: "Login failed. Please try again." });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => res.status(200).json({ message: "Logged out" }));
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(401).json({ message: "User not found" });
    res.status(200).json(user);
  });

  // ── Helpers ─────────────────────────────────────────────────────────────
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not authenticated" });
    next();
  };

  /** Returns true if the user may proceed; sends 402 and returns false if blocked. */
  async function canUseFeature(req: any, res: any, feature: string): Promise<boolean> {
    const userId: number = req.session.userId;
    const hasAccess = await storage.hasActiveAccess(userId, feature);
    if (hasAccess) return true;
    const count = await storage.getFeatureUsageCount(userId, feature);
    if (count < FREE_LIMIT) return true;
    res.status(402).json({ message: "Usage limit reached", feature, used: count, limit: FREE_LIMIT });
    return false;
  }

  // ── Usage & Payment ──────────────────────────────────────────────────────
  app.get('/api/usage/status', requireAuth, async (req, res) => {
    try {
      const userId: number = req.session.userId!;
      const usageMap = await storage.getUserUsageMap(userId);
      res.status(200).json({ usageMap, limit: FREE_LIMIT });
    } catch {
      res.status(500).json({ message: "Failed to fetch usage" });
    }
  });

  app.post('/api/payment/submit', requireAuth, async (req, res) => {
    try {
      const { type, feature, utrId, amountInr } = req.body;
      if (!type || !utrId || !amountInr) return res.status(400).json({ message: "Missing fields" });
      if (!['daily', 'ultra'].includes(type)) return res.status(400).json({ message: "Invalid type" });

      const utr = utrId.trim();

      // ── UTR format validation ──────────────────────────────────────────
      // Standard UPI UTR: exactly 12 digits, all numeric
      if (!/^\d{12}$/.test(utr)) {
        return res.status(400).json({
          message: "Invalid UTR format. A valid UPI Transaction ID is exactly 12 digits (numbers only).",
          field: "utrId"
        });
      }

      // Reject obviously fake/random patterns
      // 1. All same digit: "111111111111", "000000000000"
      if (/^(\d)\1{11}$/.test(utr)) {
        return res.status(400).json({ message: "Invalid transaction ID. Please enter the real UTR from your UPI app.", field: "utrId" });
      }
      // 2. Simple ascending sequences: 012345678901, 123456789012
      const digits = utr.split('').map(Number);
      let isAscending = true, isDescending = true;
      for (let i = 1; i < digits.length; i++) {
        if (digits[i] !== (digits[i - 1] + 1) % 10) isAscending = false;
        if (digits[i] !== (digits[i - 1] - 1 + 10) % 10) isDescending = false;
      }
      if (isAscending || isDescending) {
        return res.status(400).json({ message: "Invalid transaction ID. Please enter the real UTR from your UPI app.", field: "utrId" });
      }
      // 3. Repeating 2-digit pattern: "121212121212", "345634563456"
      const twoDigit = utr.substring(0, 2);
      if (utr === twoDigit.repeat(6)) {
        return res.status(400).json({ message: "Invalid transaction ID. Please enter the real UTR from your UPI app.", field: "utrId" });
      }
      // 4. Too low entropy — more than 9 of the same digit
      const digitFreq: Record<number, number> = {};
      for (const d of digits) { digitFreq[d] = (digitFreq[d] ?? 0) + 1; }
      const maxFreq = Math.max(...Object.values(digitFreq));
      if (maxFreq >= 9) {
        return res.status(400).json({ message: "Invalid transaction ID. Please enter the real UTR from your UPI app.", field: "utrId" });
      }

      // ── Duplicate UTR check ────────────────────────────────────────────
      const alreadyUsed = await storage.isUtrAlreadyUsed(utr);
      if (alreadyUsed) {
        return res.status(400).json({
          message: "This transaction ID has already been used. Each payment can only be used once.",
          field: "utrId"
        });
      }
      // ──────────────────────────────────────────────────────────────────

      const userId: number = req.session.userId!;
      const now = new Date();
      const validUntil = new Date(now);
      if (type === 'daily') validUntil.setDate(validUntil.getDate() + 1);
      else validUntil.setDate(validUntil.getDate() + 30);

      const sub = await storage.createSubscription(
        userId, type,
        type === 'daily' ? (feature || null) : null,
        utr, amountInr, validUntil
      );
      res.status(201).json({ success: true, subscription: sub });
    } catch (err) {
      console.error('Payment submit error:', err);
      res.status(500).json({ message: "Failed to record payment" });
    }
  });

  // ── Wellness Plans ───────────────────────────────────────────────────────
  app.post(api.plans.generate.path, requireAuth, async (req, res) => {
    try {
      if (!await canUseFeature(req, res, 'plan')) return;

      const input = api.plans.generate.input.parse(req.body);
      const userId = req.session.userId!;
      const prompt = `Act as an AI Health & Wellness Coach. Create a personalized wellness plan for the following user profile:
Age: ${input.age}
Weight: ${input.weight} kg
Sleep: ${input.sleepHours} hours/night
Exercise Level: ${input.exerciseLevel}
Stress Level: ${input.stressLevel}
Goal: ${input.healthGoal}

Return a JSON object matching this structure EXACTLY (no markdown wrappers):
{
  "dailyRoutine": ["string"],
  "exerciseSuggestions": ["string"],
  "nutritionTips": ["string"],
  "sleepImprovement": ["string"],
  "stressManagement": ["string"]
}`;
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });
      const planData = JSON.parse(response.choices[0].message.content || "{}");
      const shareId = randomBytes(8).toString('hex');
      const plan = await storage.createWellnessPlan({ ...input, userId }, planData, shareId);

      const hasAccess = await storage.hasActiveAccess(userId, 'plan');
      if (!hasAccess) await storage.incrementFeatureUsage(userId, 'plan');

      res.status(201).json(plan);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      } else {
        console.error(err);
        res.status(500).json({ message: "Failed to generate plan" });
      }
    }
  });

  app.get(api.plans.getLatest.path, requireAuth, async (req, res) => {
    const plan = await storage.getLatestWellnessPlan(req.session.userId!);
    if (!plan) return res.status(404).json({ message: "No plan found" });
    res.status(200).json(plan);
  });

  app.get(api.plans.getByShareId.path, async (req, res) => {
    const plan = await storage.getWellnessPlanByShareId(req.params.shareId);
    if (!plan) return res.status(404).json({ message: "Shared plan not found" });
    res.status(200).json(plan);
  });

  // ── Habits ───────────────────────────────────────────────────────────────
  app.get(api.habits.getToday.path, requireAuth, async (req, res) => {
    const date = new Date().toISOString().split('T')[0];
    let log = await storage.getHabitLog(req.session.userId!, date);
    if (!log) {
      log = await storage.updateHabitLog(req.session.userId!, date, { waterIntake: 0, sleepHours: 0, exerciseMinutes: 0 });
    }
    res.status(200).json(log);
  });

  app.put(api.habits.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.habits.update.input.parse(req.body);
      const date = new Date().toISOString().split('T')[0];
      const log = await storage.updateHabitLog(req.session.userId!, date, input);
      res.status(200).json(log);
    } catch {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get('/api/habits/weekly', requireAuth, async (req, res) => {
    try {
      const logs = await storage.getWeeklyHabitLogs(req.session.userId!);
      res.status(200).json(logs);
    } catch {
      res.status(500).json({ message: "Failed to fetch weekly habits" });
    }
  });

  app.get('/api/habits/streak', requireAuth, async (req, res) => {
    try {
      const streak = await storage.getHabitStreak(req.session.userId!);
      res.status(200).json({ streak });
    } catch {
      res.status(500).json({ message: "Failed to fetch streak" });
    }
  });

  app.get('/api/habits/score', requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const date = new Date().toISOString().split('T')[0];
      const log = await storage.getHabitLog(userId, date);
      const streak = await storage.getHabitStreak(userId);

      const water = log?.waterIntake ?? 0;
      const sleep = log?.sleepHours ?? 0;
      const exercise = log?.exerciseMinutes ?? 0;

      const waterScore = Math.min(30, Math.round((water / 8) * 30));
      const sleepScore = Math.min(30, Math.round((sleep / 8) * 30));
      const exerciseScore = Math.min(20, Math.round((exercise / 60) * 20));
      const streakScore = streak >= 7 ? 20 : streak >= 3 ? 10 : streak >= 1 ? 5 : 0;
      const total = waterScore + sleepScore + exerciseScore + streakScore;

      res.status(200).json({
        score: total,
        breakdown: { water: waterScore, sleep: sleepScore, exercise: exerciseScore, streak: streakScore },
        streak,
      });
    } catch {
      res.status(500).json({ message: "Failed to calculate score" });
    }
  });

  // ── Chat ─────────────────────────────────────────────────────────────────
  app.post(api.chat.send.path, requireAuth, async (req, res) => {
    try {
      if (!await canUseFeature(req, res, 'chat')) return;

      const input = api.chat.send.input.parse(req.body);
      const userId = req.session.userId!;

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: `You are AroMi AI, an adaptive health & wellness coach. Your primary goal is to provide dynamic, specific, and actionable suggestions based on any health issues or concerns the user presents.

Key responsibilities:
- Listen to health concerns (fatigue, stress, weight, sleep, fitness, nutrition, etc.)
- Provide personalized suggestions based on their input.
- Always offer 2-3 practical tips or lifestyle adjustments.
- Maintain a warm, supportive, and professional tone.
- Keep responses concise (under 3 sentences per tip).
- If symptoms sound serious, emphasize the importance of consulting a medical professional.
- Focus on holistic wellness: movement, diet, mental health, and sleep.`
          },
          { role: "user", content: input.message }
        ],
      });

      const replyText = response.choices[0].message.content || "I'm here to help!";
      let audioBase64 = undefined;
      try {
        const audioBuffer = await textToSpeech(replyText, "nova", "mp3");
        audioBase64 = `data:audio/mp3;base64,${audioBuffer.toString('base64')}`;
      } catch (audioErr) {
        console.error("TTS generation failed:", audioErr);
      }

      const hasAccess = await storage.hasActiveAccess(userId, 'chat');
      if (!hasAccess) await storage.incrementFeatureUsage(userId, 'chat');

      res.status(200).json({ reply: replyText, audioUrl: audioBase64 });
    } catch (err) {
      console.error("Chat error:", err);
      res.status(500).json({ message: "Failed to process chat" });
    }
  });

  // ── Barcode ───────────────────────────────────────────────────────────────
  app.get('/api/barcode/lookup/:barcode', requireAuth, async (req, res) => {
    const { barcode } = req.params;
    try {
      if (!await canUseFeature(req, res, 'barcode')) return;

      const offRes = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`,
        { headers: { 'User-Agent': 'AroMiAI/1.0 (health wellness app)' } }
      );
      const offData = await offRes.json() as any;

      if (offData.status === 0 || !offData.product) {
        return res.status(404).json({ message: 'Product not found in database. Try scanning a packaged food item.' });
      }

      const p = offData.product;
      const n = p.nutriments || {};
      const nutrition = {
        calories: n['energy-kcal_100g'] ?? n['energy-kcal'] ?? null,
        protein: n['proteins_100g'] ?? null,
        carbs: n['carbohydrates_100g'] ?? null,
        fat: n['fat_100g'] ?? null,
        fiber: n['fiber_100g'] ?? null,
        sugar: n['sugars_100g'] ?? null,
        sodium: n['sodium_100g'] != null ? Math.round(n['sodium_100g'] * 1000) : null,
      };
      const vitaminKeys = Object.keys(n).filter(k => k.startsWith('vitamin') && k.endsWith('_100g') && n[k] > 0);
      const vitamins = vitaminKeys.map(k => k.replace('_100g', '').replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()));
      const productName = p.product_name || p.product_name_en || 'Unknown Product';
      const brand = p.brands || undefined;
      const servingSize = p.serving_size || undefined;

      const nutritionSummary = `Product: ${productName}. Per 100g — Calories: ${nutrition.calories ?? 'unknown'} kcal, Protein: ${nutrition.protein ?? 'unknown'}g, Carbs: ${nutrition.carbs ?? 'unknown'}g, Sugar: ${nutrition.sugar ?? 'unknown'}g, Fat: ${nutrition.fat ?? 'unknown'}g, Fiber: ${nutrition.fiber ?? 'unknown'}g, Sodium: ${nutrition.sodium ?? 'unknown'}mg.`;
      const aiRes = await openai.chat.completions.create({
        model: 'gpt-5.1',
        messages: [
          { role: 'system', content: 'You are a nutrition expert. Based on food nutrition data, give a short verdict on whether someone should eat this product. Respond with JSON only: { "verdict": "yes" | "moderate" | "no", "reason": "one sentence explanation" }' },
          { role: 'user', content: nutritionSummary },
        ],
        response_format: { type: 'json_object' },
      });
      const recommendation = JSON.parse(aiRes.choices[0].message.content || '{"verdict":"moderate","reason":"Nutritional data available but verdict unclear."}');

      const userId = req.session.userId!;
      const hasAccess = await storage.hasActiveAccess(userId, 'barcode');
      if (!hasAccess) await storage.incrementFeatureUsage(userId, 'barcode');

      res.status(200).json({ barcode, productName, brand, servingSize, nutrition, vitamins, recommendation });
    } catch (err) {
      console.error('Barcode lookup error:', err);
      res.status(500).json({ message: 'Failed to lookup product' });
    }
  });

  // ── TTS ───────────────────────────────────────────────────────────────────
  app.post(api.tts.generate.path, requireAuth, async (req, res) => {
    try {
      const input = api.tts.generate.input.parse(req.body);
      const audioBuffer = await textToSpeech(input.text, "nova", "mp3");
      const audioUrl = `data:audio/mp3;base64,${audioBuffer.toString('base64')}`;
      res.status(200).json({ audioUrl });
    } catch (err) {
      console.error("TTS error:", err);
      res.status(500).json({ message: "Failed to generate audio" });
    }
  });

  // ── Food Analysis ─────────────────────────────────────────────────────────
  app.post(api.food.analyze.path, requireAuth, async (req, res) => {
    try {
      if (!await canUseFeature(req, res, 'food_scanner')) return;

      const input = api.food.analyze.input.parse(req.body);
      const userId = req.session.userId!;

      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [{
          role: "user",
          content: [
            { type: "image_url", image_url: { url: input.image } },
            { type: "text", text: `Analyze this food image and provide detailed nutrition information in JSON format:
{
  "foodName": "name of the food",
  "description": "brief description",
  "calories": number,
  "servingSize": "typical serving size",
  "macronutrients": { "protein": "Xg", "carbs": "Xg", "fat": "Xg", "fiber": "Xg" },
  "vitamins": ["vitamin A", "vitamin C", ...],
  "healthBenefits": ["benefit 1", "benefit 2", ...],
  "healthierAlternative": { "name": "healthier food swap name", "reason": "one sentence why it is better", "calories": number }
}` }
          ],
        }],
        response_format: { type: "json_object" },
      });
      const analysis = JSON.parse(response.choices[0].message.content || "{}");

      const hasAccess = await storage.hasActiveAccess(userId, 'food_scanner');
      if (!hasAccess) await storage.incrementFeatureUsage(userId, 'food_scanner');

      res.status(200).json(analysis);
    } catch (err) {
      console.error("Food analysis error:", err);
      res.status(500).json({ message: "Failed to analyze food" });
    }
  });

  // ── Blood Pressure ────────────────────────────────────────────────────────
  app.post(api.bloodPressure.analyze.path, requireAuth, async (req, res) => {
    try {
      if (!await canUseFeature(req, res, 'blood_pressure')) return;

      const input = api.bloodPressure.analyze.input.parse(req.body);
      const userId = req.session.userId!;

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: "You are a health advisor. Analyze blood pressure readings and provide helpful suggestions. Return ONLY valid JSON with no markdown." },
          { role: "user", content: `Analyze this blood pressure reading: Systolic=${input.systolic}, Diastolic=${input.diastolic}, Heart Rate=${input.heartRate}. Provide response in JSON format:
{
  "status": "Normal/Elevated/High",
  "statusDescription": "brief explanation",
  "suggestions": ["suggestion 1", "suggestion 2", ...],
  "riskFactors": ["factor 1", "factor 2", ...] (optional)
}` }
        ],
        response_format: { type: "json_object" },
      });
      const analysis = JSON.parse(response.choices[0].message.content || "{}");

      const hasAccess = await storage.hasActiveAccess(userId, 'blood_pressure');
      if (!hasAccess) await storage.incrementFeatureUsage(userId, 'blood_pressure');

      res.status(200).json(analysis);
    } catch (err) {
      console.error("Blood pressure analysis error:", err);
      res.status(500).json({ message: "Failed to analyze blood pressure" });
    }
  });

  return httpServer;
}
