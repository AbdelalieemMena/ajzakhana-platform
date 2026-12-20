import { z } from "zod";

export const academicProfileInput = z.object({
  college: z.string().trim().min(2).max(180),
  department: z.string().trim().min(2).max(180),
  academicYear: z.string().trim().min(1).max(80),
  semester: z.string().trim().min(1).max(80),
});

export const personalProfileInput = z.object({
  userCategory: z.enum(["student", "graduate"]),
  studentLevel: z.enum(["high_school", "university"]).nullable().optional(),
  university: z.string().trim().max(180).nullable().optional(),
  college: z.string().trim().max(180).nullable().optional(),
  department: z.string().trim().max(180).nullable().optional(),
  academicYear: z.string().trim().max(80).nullable().optional(),
  semester: z.string().trim().max(80).nullable().optional(),
  highSchoolTrack: z.string().trim().max(80).nullable().optional(),
  jobTitle: z.string().trim().max(160).nullable().optional(),
  workplace: z.string().trim().max(180).nullable().optional(),
  bio: z.string().trim().max(600).nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.userCategory === "student") {
    const level = data.studentLevel ?? "university";
    if (level === "university") {
      if (!data.college || data.college.trim().length < 2) {
        ctx.addIssue({ code: "custom", path: ["college"], message: "اختَر كليتك أو اكتبها." });
      }
      if (!data.university || data.university.trim().length < 2) {
        ctx.addIssue({ code: "custom", path: ["university"], message: "اختَر جامعتك أو اكتبها." });
      }
    } else {
      if (!data.academicYear || data.academicYear.trim().length < 1) {
        ctx.addIssue({ code: "custom", path: ["academicYear"], message: "اختَر الصف الدراسي." });
      }
    }
  } else {
    if (!data.jobTitle || data.jobTitle.trim().length < 2) {
      ctx.addIssue({ code: "custom", path: ["jobTitle"], message: "اكتب مجالك أو شغلك الحالي." });
    }
  }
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
