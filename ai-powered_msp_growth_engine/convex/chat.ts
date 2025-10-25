import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const sendMessage = action({
  args: {
    message: v.string(),
    clientId: v.optional(v.id("clients")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get context data
    const summary = await ctx.runQuery(api.transactions.getFinancialSummary);
    const clients = await ctx.runQuery(api.clients.list);

    // Generate AI response based on message content
    let response = "";
    const message = args.message.toLowerCase();

    if (message.includes("profit") || message.includes("revenue")) {
      response = `Based on your current data, you have ₹${summary.totalIncome.toLocaleString()} in total revenue with ₹${summary.totalExpenses.toLocaleString()} in expenses, resulting in a net profit of ₹${summary.netProfit.toLocaleString()}. Your profit margin is ${summary.profitMargin.toFixed(1)}%.`;
    } else if (message.includes("client") || message.includes("customer")) {
      const topClient = clients.sort((a: any, b: any) => b.roi - a.roi)[0];
      response = `You have ${clients.length} clients. Your most profitable client is ${topClient?.company || "N/A"} with an ROI of ${topClient?.roi.toFixed(1) || 0}%. Consider focusing on similar high-value relationships.`;
    } else if (message.includes("expense") || message.includes("cost")) {
      const topExpense = Object.entries(summary.expensesByCategory).sort(([,a], [,b]) => (b as number) - (a as number))[0];
      response = `Your largest expense category is ${topExpense?.[0] || "N/A"} at ₹${topExpense?.[1]?.toLocaleString() || 0}. Consider optimizing this area for better profitability.`;
    } else if (message.includes("recommendation") || message.includes("advice")) {
      response = "Based on your financial data, I recommend: 1) Focus on your top 20% most profitable clients, 2) Optimize your largest expense categories, 3) Implement automated invoicing to improve cash flow, 4) Consider premium service tiers for high-value clients.";
    } else {
      response = "I can help you analyze your financial data, client profitability, expense optimization, and growth strategies. Try asking about your profits, top clients, or expense breakdown!";
    }

    // Store the conversation
    await ctx.runMutation(api.chat.saveMessage, {
      message: args.message,
      response,
      context: args.clientId ? { clientId: args.clientId } : undefined,
    });

    return response;
  },
});

export const saveMessage = mutation({
  args: {
    message: v.string(),
    response: v.string(),
    context: v.optional(v.object({
      clientId: v.optional(v.id("clients")),
      type: v.optional(v.string()),
    })),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("chatMessages", {
      ...args,
      userId,
    });
  },
});

export const getHistory = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("chatMessages")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(20);
  },
});
