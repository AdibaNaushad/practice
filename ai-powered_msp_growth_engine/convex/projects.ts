import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    name: v.string(),
    description: v.optional(v.string()),
    value: v.number(),
    startDate: v.number(),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const projectId = await ctx.db.insert("projects", {
      ...args,
      status: "active",
      userId,
    });

    // Update client revenue
    const client = await ctx.db.get(args.clientId);
    if (client) {
      await ctx.db.patch(args.clientId, {
        totalRevenue: client.totalRevenue + args.value,
        profitabilityScore: Math.min(100, client.profitabilityScore + 10),
      });
    }

    // Generate AI insight
    await ctx.db.insert("insights", {
      clientId: args.clientId,
      type: "profitability",
      title: "New Project Added",
      content: `Project "${args.name}" worth ₹${args.value.toLocaleString()} has been added. This represents a significant revenue opportunity. Consider allocating your best resources to ensure successful delivery and client satisfaction.`,
      confidence: 0.9,
      userId,
    });

    return projectId;
  },
});

export const listByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("projects")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("projects"),
    status: v.union(v.literal("active"), v.literal("completed"), v.literal("paused")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.patch(args.id, { status: args.status });
    return args.id;
  },
});
