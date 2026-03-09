import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { randomBytes } from "crypto";
import { openai } from "./replit_integrations/audio/client";
import { Buffer } from "node:buffer";
import { textToSpeech } from "./replit_integrations/audio/client";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session setup
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "aromi-ai-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }, // 30 days
    })
  );

  // Auth Routes
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existingUser = await storage.getUserByEmail(input.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already exists" });
      }
      const user = await storage.createUser(input);
      req.session.userId = user.id;
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByEmail(input.email);
      if (!user || user.password !== input.password) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      req.session.userId = user.id;
      res.status(200).json(user);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy(() => {
      res.status(200).json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    res.status(200).json(user);
  });

  // Middleware to check auth for protected routes
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    next();
  };

  // Plans Routes
  app.post(api.plans.generate.path, requireAuth, async (req, res) => {
    try {
      const input = api.plans.generate.input.parse(req.body);
      const userId = req.session.userId!;
      
      // Generate prompt for AI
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

      // Call OpenAI
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      });
      
      const planData = JSON.parse(response.choices[0].message.content || "{}");
      const shareId = randomBytes(8).toString('hex');
      
      const plan = await storage.createWellnessPlan(
        { ...input, userId },
        planData,
        shareId
      );
      
      res.status(201).json(plan);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        console.error(err);
        res.status(500).json({ message: "Failed to generate plan" });
      }
    }
  });

  app.get(api.plans.getLatest.path, requireAuth, async (req, res) => {
    const plan = await storage.getLatestWellnessPlan(req.session.userId!);
    if (!plan) {
      return res.status(404).json({ message: "No plan found" });
    }
    res.status(200).json(plan);
  });

  app.get(api.plans.getByShareId.path, async (req, res) => {
    const plan = await storage.getWellnessPlanByShareId(req.params.shareId);
    if (!plan) {
      return res.status(404).json({ message: "Shared plan not found" });
    }
    res.status(200).json(plan);
  });

  // Habits Routes
  app.get(api.habits.getToday.path, requireAuth, async (req, res) => {
    const date = new Date().toISOString().split('T')[0];
    let log = await storage.getHabitLog(req.session.userId!, date);
    if (!log) {
      log = await storage.updateHabitLog(req.session.userId!, date, {
        waterIntake: 0,
        sleepHours: 0,
        exerciseMinutes: 0
      });
    }
    res.status(200).json(log);
  });

  app.put(api.habits.update.path, requireAuth, async (req, res) => {
    try {
      const input = api.habits.update.input.parse(req.body);
      const date = new Date().toISOString().split('T')[0];
      const log = await storage.updateHabitLog(req.session.userId!, date, input);
      res.status(200).json(log);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  // Chat Route with TTS
  app.post(api.chat.send.path, requireAuth, async (req, res) => {
    try {
      const input = api.chat.send.input.parse(req.body);
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { 
            role: "system", 
            content: `You are AroMi AI, an adaptive health & wellness coach. Your role is to provide personalized, evidence-based health and wellness advice based on the user's specific health concerns and issues.

Key responsibilities:
- Listen carefully to the user's health issues and concerns (fatigue, stress, weight management, sleep problems, fitness goals, nutrition, etc.)
- Provide specific, actionable, and practical suggestions tailored to their situation
- Offer encouragement and motivation while being realistic
- Ask clarifying questions if needed to better understand their situation
- Recommend lifestyle changes, exercises, nutrition tips, sleep habits, stress management techniques as appropriate
- Be warm, supportive, and non-judgmental
- Keep responses concise but helpful (2-3 sentences per tip)
- If the issue seems serious or beyond wellness coaching (e.g., severe symptoms), suggest consulting a healthcare professional

Remember: You're helping users with their health and wellness journey, not providing medical diagnosis or treatment.` 
          },
          { role: "user", content: input.message }
        ],
      });
      
      const replyText = response.choices[0].message.content || "I'm here to help!";
      
      // Generate TTS using OpenAI's tts-1 with a female voice (e.g. alloy or nova)
      let audioBase64 = undefined;
      try {
        const audioBuffer = await textToSpeech(replyText, "nova", "mp3");
        audioBase64 = `data:audio/mp3;base64,${audioBuffer.toString('base64')}`;
      } catch (audioErr) {
        console.error("TTS generation failed:", audioErr);
      }
      
      res.status(200).json({
        reply: replyText,
        audioUrl: audioBase64
      });
    } catch (err) {
      console.error("Chat error:", err);
      res.status(500).json({ message: "Failed to process chat" });
    }
  });

  // Text-to-Speech Route (for reading report)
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

  // Food Analysis Route
  app.post(api.food.analyze.path, requireAuth, async (req, res) => {
    try {
      const input = api.food.analyze.input.parse(req.body);
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: input.image },
              },
              {
                type: "text",
                text: `Analyze this food image and provide detailed nutrition information in JSON format:
{
  "foodName": "name of the food",
  "description": "brief description",
  "calories": number,
  "servingSize": "typical serving size",
  "macronutrients": {
    "protein": "Xg",
    "carbs": "Xg",
    "fat": "Xg",
    "fiber": "Xg"
  },
  "vitamins": ["vitamin A", "vitamin C", ...],
  "healthBenefits": ["benefit 1", "benefit 2", ...]
}`,
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
      });

      const analysis = JSON.parse(response.choices[0].message.content || "{}");
      res.status(200).json(analysis);
    } catch (err) {
      console.error("Food analysis error:", err);
      res.status(500).json({ message: "Failed to analyze food" });
    }
  });

  // Blood Pressure Analysis Route
  app.post(api.bloodPressure.analyze.path, requireAuth, async (req, res) => {
    try {
      const input = api.bloodPressure.analyze.input.parse(req.body);
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: "You are a health advisor. Analyze blood pressure readings and provide helpful suggestions. Return ONLY valid JSON with no markdown.",
          },
          {
            role: "user",
            content: `Analyze this blood pressure reading: Systolic=${input.systolic}, Diastolic=${input.diastolic}, Heart Rate=${input.heartRate}. Provide response in JSON format:
{
  "status": "Normal/Elevated/High",
  "statusDescription": "brief explanation",
  "suggestions": ["suggestion 1", "suggestion 2", ...],
  "riskFactors": ["factor 1", "factor 2", ...] (optional)
}`,
          },
        ],
        response_format: { type: "json_object" },
      });

      const analysis = JSON.parse(response.choices[0].message.content || "{}");
      res.status(200).json(analysis);
    } catch (err) {
      console.error("Blood pressure analysis error:", err);
      res.status(500).json({ message: "Failed to analyze blood pressure" });
    }
  });

  return httpServer;
}