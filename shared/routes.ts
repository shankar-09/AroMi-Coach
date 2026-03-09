import { z } from 'zod';
import { insertUserSchema, insertWellnessPlanSchema, users, wellnessPlans, habitLogs } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/auth/register' as const,
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/auth/login' as const,
      input: insertUserSchema,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout' as const,
      responses: {
        200: z.object({ message: z.string() }),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me' as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  plans: {
    generate: {
      method: 'POST' as const,
      path: '/api/plans/generate' as const,
      input: insertWellnessPlanSchema.omit({ userId: true }),
      responses: {
        201: z.custom<typeof wellnessPlans.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      },
    },
    getLatest: {
      method: 'GET' as const,
      path: '/api/plans/latest' as const,
      responses: {
        200: z.custom<typeof wellnessPlans.$inferSelect>(),
        404: errorSchemas.notFound,
        401: errorSchemas.unauthorized,
      },
    },
    getByShareId: {
      method: 'GET' as const,
      path: '/api/plans/shared/:shareId' as const,
      responses: {
        200: z.custom<typeof wellnessPlans.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  habits: {
    getToday: {
      method: 'GET' as const,
      path: '/api/habits/today' as const,
      responses: {
        200: z.custom<typeof habitLogs.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/habits/today' as const,
      input: z.object({
        waterIntake: z.number().optional(),
        sleepHours: z.number().optional(),
        exerciseMinutes: z.number().optional(),
      }),
      responses: {
        200: z.custom<typeof habitLogs.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  chat: {
    send: {
      method: 'POST' as const,
      path: '/api/chat' as const,
      input: z.object({ message: z.string() }),
      responses: {
        200: z.object({ 
          reply: z.string(),
          audioUrl: z.string().optional() 
        }),
        401: errorSchemas.unauthorized,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}