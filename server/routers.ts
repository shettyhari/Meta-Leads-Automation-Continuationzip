import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      const user = opts.ctx.user;
      if (!user) return null;
      const { passwordHash: _, ...safeUser } = user;
      return safeUser;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Automation procedures
  automation: router({
    // Get all automations for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getAutomationsByUserId(ctx.user.id);
    }),

    // Get a specific automation
    getById: protectedProcedure
      .input(z.object({ automationId: z.number() }))
      .query(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        return automation;
      }),

    // Get automation with field mappings
    getWithMappings: protectedProcedure
      .input(z.object({ automationId: z.number() }))
      .query(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        const mappings = await db.getFieldMappingsByAutomationId(input.automationId);
        return { automation, mappings };
      }),

    // Create a new automation
    create: protectedProcedure
      .input(z.object({
        metaTokenId: z.number(),
        googleTokenId: z.number(),
        leadFormId: z.string(),
        leadFormName: z.string().optional(),
        spreadsheetId: z.string(),
        spreadsheetName: z.string().optional(),
        worksheetId: z.string(),
        worksheetName: z.string(),
        webhookUrl: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const automation = await db.createAutomation({
          userId: ctx.user.id,
          metaTokenId: input.metaTokenId,
          googleTokenId: input.googleTokenId,
          leadFormId: input.leadFormId,
          leadFormName: input.leadFormName,
          spreadsheetId: input.spreadsheetId,
          spreadsheetName: input.spreadsheetName,
          worksheetId: input.worksheetId,
          worksheetName: input.worksheetName,
          webhookUrl: input.webhookUrl,
          webhookVerified: false,
          isActive: true,
        });
        return automation;
      }),

    // Update automation
    update: protectedProcedure
      .input(z.object({
        automationId: z.number(),
        updates: z.object({
          webhookVerified: z.boolean().optional(),
          isActive: z.boolean().optional(),
          leadFormName: z.string().optional(),
          spreadsheetName: z.string().optional(),
          worksheetName: z.string().optional(),
        }),
      }))
      .mutation(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        return await db.updateAutomation(input.automationId, input.updates);
      }),

    // Delete automation
    delete: protectedProcedure
      .input(z.object({ automationId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        return await db.deleteAutomation(input.automationId);
      }),
  }),

  // Field mapping procedures
  fieldMapping: router({
    // Save field mappings for an automation
    save: protectedProcedure
      .input(z.object({
        automationId: z.number(),
        mappings: z.array(z.object({
          metaFieldName: z.string(),
          metaFieldLabel: z.string().optional(),
          sheetColumnName: z.string(),
          isCustom: z.boolean().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        const mappingsWithAutomationId = input.mappings.map(m => ({
          ...m,
          automationId: input.automationId,
        }));
        return await db.saveFieldMappings(input.automationId, mappingsWithAutomationId);
      }),

    // Get field mappings for an automation
    getByAutomationId: protectedProcedure
      .input(z.object({ automationId: z.number() }))
      .query(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        return await db.getFieldMappingsByAutomationId(input.automationId);
      }),
  }),

  // Synced leads procedures
  lead: router({
    // Get leads for an automation
    list: protectedProcedure
      .input(z.object({
        automationId: z.number(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }))
      .query(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        const leads = await db.getSyncedLeadsByAutomationId(input.automationId, input.limit, input.offset);
        const total = await db.countSyncedLeadsByAutomationId(input.automationId);
        return { leads, total };
      }),

    // Get total synced leads count for user
    getTotalCount: protectedProcedure.query(async ({ ctx }) => {
      return await db.countTotalSyncedLeads(ctx.user.id);
    }),
  }),

  // Error log procedures
  errorLog: router({
    // Get error logs for an automation
    list: protectedProcedure
      .input(z.object({
        automationId: z.number(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }))
      .query(async ({ input, ctx }) => {
        const automation = await db.getAutomationById(input.automationId);
        if (!automation || automation.userId !== ctx.user.id) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        const logs = await db.getErrorLogsByAutomationId(input.automationId, input.limit, input.offset);
        const total = await db.countErrorLogsByAutomationId(input.automationId);
        return { logs, total };
      }),
  }),

  // Dashboard procedures
  dashboard: router({
    // Get dashboard overview
    getOverview: protectedProcedure.query(async ({ ctx }) => {
      const automations = await db.getAutomationsByUserId(ctx.user.id);
      const totalLeads = await db.countTotalSyncedLeads(ctx.user.id);
      const recentActivity = await db.getRecentActivityByUserId(ctx.user.id, 10);
      
      return {
        automationCount: automations.length,
        totalLeads,
        recentActivity,
        automations,
      };
    }),
  }),

  // OAuth token procedures
  oauth: router({
    // Save Meta OAuth token
    saveMetaToken: protectedProcedure
      .input(z.object({
        accessToken: z.string(),
        pageId: z.string(),
        pageName: z.string().optional(),
        refreshToken: z.string().optional(),
        expiresAt: z.date().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return await db.saveMetaOAuthToken(
          ctx.user.id,
          input.accessToken,
          input.pageId,
          input.pageName,
          input.refreshToken,
          input.expiresAt
        );
      }),

    // Get Meta OAuth token
    getMetaToken: protectedProcedure.query(async ({ ctx }) => {
      return await db.getMetaOAuthTokenByUserId(ctx.user.id);
    }),

    // Save Google OAuth token
    saveGoogleToken: protectedProcedure
      .input(z.object({
        accessToken: z.string(),
        refreshToken: z.string().optional(),
        expiresAt: z.date().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return await db.saveGoogleOAuthToken(
          ctx.user.id,
          input.accessToken,
          input.refreshToken,
          input.expiresAt
        );
      }),

    // Get Google OAuth token
    getGoogleToken: protectedProcedure.query(async ({ ctx }) => {
      return await db.getGoogleOAuthTokenByUserId(ctx.user.id);
    }),
    
    // Get Meta Auth URL
    getMetaAuthUrl: protectedProcedure.query(async ({ ctx }) => {
      const { getMetaAuthUrl } = await import("./oauth-handlers");
      return { url: getMetaAuthUrl(ctx.user.id.toString()) };
    }),

    // Get Google Auth URL
    getGoogleAuthUrl: protectedProcedure.query(async ({ ctx }) => {
      const { getGoogleAuthUrl } = await import("./oauth-handlers");
      return { url: getGoogleAuthUrl(ctx.user.id.toString()) };
    }),
  }),

  // External data fetching procedures
  external: router({
    // Fetch Meta Lead Forms for a page
    getMetaLeadForms: protectedProcedure
      .input(z.object({ pageId: z.string() }))
      .query(async ({ input, ctx }) => {
        const token = await db.getMetaOAuthTokenByUserId(ctx.user.id);
        if (!token) throw new TRPCError({ code: "UNAUTHORIZED", message: "Meta token not found" });
        const { fetchMetaLeadForms } = await import("./oauth-handlers");
        return await fetchMetaLeadForms(input.pageId, token.accessToken);
      }),

    // Fetch Meta Lead Form fields
    getMetaLeadFormFields: protectedProcedure
      .input(z.object({ formId: z.string() }))
      .query(async ({ input, ctx }) => {
        const token = await db.getMetaOAuthTokenByUserId(ctx.user.id);
        if (!token) throw new TRPCError({ code: "UNAUTHORIZED", message: "Meta token not found" });
        const { fetchMetaLeadFormFields } = await import("./oauth-handlers");
        return await fetchMetaLeadFormFields(input.formId, token.accessToken);
      }),

    // Fetch Google Spreadsheets
    getGoogleSpreadsheets: protectedProcedure.query(async ({ ctx }) => {
      const token = await db.getGoogleOAuthTokenByUserId(ctx.user.id);
      if (!token) throw new TRPCError({ code: "UNAUTHORIZED", message: "Google token not found" });
      const { fetchGoogleSpreadsheets } = await import("./oauth-handlers");
      return await fetchGoogleSpreadsheets(token.accessToken);
    }),

    // Fetch Google Worksheets
    getGoogleWorksheets: protectedProcedure
      .input(z.object({ spreadsheetId: z.string() }))
      .query(async ({ input, ctx }) => {
        const token = await db.getGoogleOAuthTokenByUserId(ctx.user.id);
        if (!token) throw new TRPCError({ code: "UNAUTHORIZED", message: "Google token not found" });
        const { fetchGoogleWorksheets } = await import("./oauth-handlers");
        return await fetchGoogleWorksheets(input.spreadsheetId, token.accessToken);
      }),
  }),
});

export type AppRouter = typeof appRouter;
