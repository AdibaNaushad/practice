import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const create = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    projectId: v.optional(v.id("projects")),
    type: v.union(v.literal("income"), v.literal("expense")),
    category: v.string(),
    amount: v.number(),
    description: v.string(),
    date: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const transactionId = await ctx.db.insert("transactions", {
      ...args,
      userId,
    });

    // Update client totals if clientId provided
    if (args.clientId) {
      const client = await ctx.db.get(args.clientId);
      if (client) {
        const updates: any = {};
        if (args.type === "income") {
          updates.totalRevenue = client.totalRevenue + args.amount;
        } else {
          updates.totalCosts = client.totalCosts + args.amount;
        }
        
        // Recalculate profitability score
        const newRevenue = updates.totalRevenue || client.totalRevenue;
        const newCosts = updates.totalCosts || client.totalCosts;
        updates.profitabilityScore = newRevenue > 0 ? Math.min(100, ((newRevenue - newCosts) / newRevenue) * 100) : 0;
        
        await ctx.db.patch(args.clientId, updates);
      }
    }

    return transactionId;
  },
});

export const list = query({
  args: {
    clientId: v.optional(v.id("clients")),
    type: v.optional(v.union(v.literal("income"), v.literal("expense"))),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    let query = ctx.db.query("transactions").withIndex("by_user", (q) => q.eq("userId", userId));

    if (args.clientId) {
      query = ctx.db.query("transactions").withIndex("by_client", (q) => q.eq("clientId", args.clientId));
    }

    if (args.type) {
      query = ctx.db.query("transactions").withIndex("by_type", (q) => q.eq("type", args.type!));
    }

    const transactions = await query.order("desc").take(args.limit || 50);

    // Enrich with client and project names
    const enrichedTransactions = await Promise.all(
      transactions.map(async (transaction) => {
        let clientName = null;
        let projectName = null;

        if (transaction.clientId) {
          const client = await ctx.db.get(transaction.clientId);
          clientName = client?.company || null;
        }

        if (transaction.projectId) {
          const project = await ctx.db.get(transaction.projectId);
          projectName = project?.name || null;
        }

        return {
          ...transaction,
          clientName,
          projectName,
        };
      })
    );

    return enrichedTransactions;
  },
});

export const getFinancialSummary = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const totalIncome = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    // Category breakdown
    const expensesByCategory = transactions
      .filter(t => t.type === "expense")
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {} as Record<string, number>);

    return {
      totalIncome,
      totalExpenses,
      netProfit,
      profitMargin,
      expensesByCategory,
      transactionCount: transactions.length,
    };
  },
});
