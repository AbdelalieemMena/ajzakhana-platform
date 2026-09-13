import { z } from "zod";

export const academicProfileInput = z.object({
  college: z.string().trim().min(2).max(180),
  department: z.string().trim().min(2).max(180),
  academicYear: z.string().trim().min(1).max(80),
  semester: z.string().trim().min(1).max(80),
});

export const notificationPreferenceInput = z.object({
  focusEnabled: z.boolean(),
  focusTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable().optional(),
  prayerEnabled: z.boolean(),
  prayerMinutesBefore: z.number().int().min(5).max(30),
  locationCity: z.string().trim().max(120).nullable().optional(),
  locationCountry: z.string().trim().max(120).nullable().optional(),
  timezone: z.string().trim().min(1).max(80),
});

export const reminderEventIdInput = z.object({
  id: z.number().int().positive(),
});
