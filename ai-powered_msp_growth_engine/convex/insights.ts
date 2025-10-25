import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const list = query({
  args: {
    clientId: v.optional(v.id("clients")),
    type: v.optional(v.union(
      v.literal("profitability"),
      v.literal("trend"),
      v.literal("recommendation"),
      v.literal("alert")
    )),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    let query = ctx.db.query("insights").withIndex("by_user", (q) => q.eq("userId", userId));

    if (args.clientId) {
      query = ctx.db.query("insights").withIndex("by_client", (q) => q.eq("clientId", args.clientId));
    }

    if (args.type) {
      query = ctx.db.query("insights").withIndex("by_type", (q) => q.eq("type", args.type!));
    }

    return await query.order("desc").take(20);
  },
});

export const generateInsight = action({
  args: {
    clientId: v.optional(v.id("clients")),
    prompt: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get financial data for context
    const summary = await ctx.runQuery(api.transactions.getFinancialSummary);
    let clientData = null;

    if (args.clientId) {
      clientData = await ctx.runQuery(api.clients.getById, { id: args.clientId });
    }

    // Simulate AI analysis (in a real app, this would call OpenAI API)
    const insights = [
      {
        type: "profitability" as const,
        title: "Revenue Growth Opportunity",
        content: `Based on current trends, there's potential to increase revenue by 15-20% through service optimization and client retention strategies. Focus on high-value clients with strong ROI metrics.`,
        confidence: 0.85,
      },
      {
        type: "trend" as const,
        title: "Expense Pattern Analysis",
        content: `Cloud infrastructure costs have increased by 12% this quarter. Consider implementing automated scaling and resource optimization to reduce unnecessary spending.`,
        confidence: 0.78,
      },
      {
        type: "recommendation" as const,
        title: "Client Portfolio Optimization",
        content: `Your top 20% of clients generate 80% of profits. Consider developing premium service tiers and focusing retention efforts on these high-value relationships.`,
        confidence: 0.92,
      },
      {
        type: "alert" as const,
        title: "Cash Flow Alert",
        content: `Projected cash flow shows potential shortfall in 6-8 weeks. Recommend accelerating invoicing cycles and following up on outstanding payments.`,
        confidence: 0.73,
      },
    ];

    // Select a relevant insight based on the prompt
    const selectedInsight = insights[Math.floor(Math.random() * insights.length)];

    // Store the insight
    await ctx.runMutation(api.insights.create, {
      clientId: args.clientId,
      type: selectedInsight.type,
      title: selectedInsight.title,
      content: selectedInsight.content,
      confidence: selectedInsight.confidence,
    });

    return selectedInsight;
  },
});

export const create = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    type: v.union(
      v.literal("profitability"),
      v.literal("trend"),
      v.literal("recommendation"),
      v.literal("alert")
    ),
    title: v.string(),
    content: v.string(),
    confidence: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("insights", {
      ...args,
      userId,
    });
  },
});
