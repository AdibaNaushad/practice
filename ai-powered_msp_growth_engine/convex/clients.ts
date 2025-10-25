import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const clients = await ctx.db
      .query("clients")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    // Get recent insights for each client
    const clientsWithInsights = await Promise.all(
      clients.map(async (client) => {
        const insights = await ctx.db
          .query("insights")
          .withIndex("by_client", (q) => q.eq("clientId", client._id))
          .order("desc")
          .take(3);

        const projects = await ctx.db
          .query("projects")
          .withIndex("by_client", (q) => q.eq("clientId", client._id))
          .collect();

        return {
          ...client,
          insights,
          projectCount: projects.length,
          roi: client.totalRevenue > 0 ? ((client.totalRevenue - client.totalCosts) / client.totalRevenue * 100) : 0,
        };
      })
    );

    return clientsWithInsights;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    company: v.string(),
    industry: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const clientId = await ctx.db.insert("clients", {
      ...args,
      status: "prospect",
      totalRevenue: 0,
      totalCosts: 0,
      profitabilityScore: 0,
      userId,
    });

    // Generate initial AI insight
    await ctx.db.insert("insights", {
      clientId,
      type: "recommendation",
      title: "New Client Onboarded",
      content: `Welcome ${args.company}! Based on their industry profile, consider focusing on cloud optimization and security services to maximize initial engagement and ROI.`,
      confidence: 0.8,
      userId,
    });

    return clientId;
  },
});

export const update = mutation({
  args: {
    id: v.id("clients"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    company: v.optional(v.string()),
    industry: v.optional(v.string()),
    status: v.optional(v.union(v.literal("active"), v.literal("inactive"), v.literal("prospect"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const getById = query({
  args: { id: v.id("clients") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const client = await ctx.db.get(args.id);
    if (!client || client.userId !== userId) return null;

    const projects = await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.id))
      .collect();

    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_client", (q) => q.eq("clientId", args.id))
      .order("desc")
      .take(10);

    const insights = await ctx.db
      .query("insights")
      .withIndex("by_client", (q) => q.eq("clientId", args.id))
      .order("desc")
      .collect();

    return {
      ...client,
      projects,
      transactions,
      insights,
      roi: client.totalRevenue > 0 ? ((client.totalRevenue - client.totalCosts) / client.totalRevenue * 100) : 0,
    };
  },
});
