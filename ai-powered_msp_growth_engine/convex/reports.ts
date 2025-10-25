import { query, mutation, action } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { api } from "./_generated/api";

export const generate = action({
  args: {
    type: v.union(v.literal("financial"), v.literal("client"), v.literal("growth")),
    period: v.object({
      start: v.number(),
      end: v.number(),
    }),
  },
  handler: async (ctx, args): Promise<{ reportId: any; title: string; content: string }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Get data for the report
    const summary = await ctx.runQuery(api.transactions.getFinancialSummary);
    const clients = await ctx.runQuery(api.clients.list);

    let title = "";
    let content = "";

    switch (args.type) {
      case "financial":
        title = "Financial Performance Report";
        content = `
# Financial Performance Report

## Executive Summary
Your business generated ₹${summary.totalIncome.toLocaleString()} in revenue with ₹${summary.totalExpenses.toLocaleString()} in expenses, resulting in a net profit of ₹${summary.netProfit.toLocaleString()}.

## Key Metrics
- **Profit Margin**: ${summary.profitMargin.toFixed(1)}%
- **Total Transactions**: ${summary.transactionCount}
- **Active Clients**: ${clients.filter((c: any) => c.status === "active").length}

## Expense Breakdown
${Object.entries(summary.expensesByCategory)
  .sort(([,a], [,b]) => (b as number) - (a as number))
  .map(([category, amount]) => `- **${category}**: ₹${(amount as number).toLocaleString()}`)
  .join('\n')}

## Recommendations
1. Focus on high-margin services to improve profitability
2. Optimize expense categories with highest spending
3. Implement automated cost tracking for better visibility
        `;
        break;

      case "client":
        const topClients = clients.sort((a: any, b: any) => b.roi - a.roi).slice(0, 5);
        title = "Client Performance Report";
        content = `
# Client Performance Report

## Top Performing Clients
${topClients.map((client: any, i: number) => `
${i + 1}. **${client.company}**
   - ROI: ${client.roi.toFixed(1)}%
   - Revenue: ₹${client.totalRevenue.toLocaleString()}
   - Projects: ${client.projectCount}
`).join('')}

## Client Portfolio Analysis
- **Total Clients**: ${clients.length}
- **Active Clients**: ${clients.filter((c: any) => c.status === "active").length}
- **Average ROI**: ${(clients.reduce((sum: number, c: any) => sum + c.roi, 0) / clients.length).toFixed(1)}%

## Strategic Recommendations
1. Develop retention programs for top 20% of clients
2. Identify upselling opportunities in high-ROI accounts
3. Replicate successful engagement models across portfolio
        `;
        break;

      case "growth":
        title = "Growth Strategy Report";
        content = `
# Growth Strategy Report

## Current Position
Your MSP business shows strong fundamentals with ${clients.length} clients and a ${summary.profitMargin.toFixed(1)}% profit margin.

## Growth Opportunities
1. **Service Expansion**: Leverage existing client relationships for new service offerings
2. **Market Penetration**: Target similar companies in high-performing client industries
3. **Operational Efficiency**: Automate routine processes to improve margins

## Financial Projections
Based on current trends, potential 12-month growth scenarios:
- **Conservative (15% growth)**: ₹${(summary.totalIncome * 1.15).toLocaleString()} revenue
- **Moderate (25% growth)**: ₹${(summary.totalIncome * 1.25).toLocaleString()} revenue
- **Aggressive (40% growth)**: ₹${(summary.totalIncome * 1.40).toLocaleString()} revenue

## Action Items
1. Implement client feedback system for service improvement
2. Develop premium service tiers for high-value clients
3. Invest in automation tools to scale operations
        `;
        break;
    }

    // Save the report
    const reportId: any = await ctx.runMutation(api.reports.save, {
      title,
      type: args.type,
      content,
      period: args.period,
    });

    return { reportId, title, content };
  },
});

export const save = mutation({
  args: {
    title: v.string(),
    type: v.union(v.literal("financial"), v.literal("client"), v.literal("growth")),
    content: v.string(),
    period: v.object({
      start: v.number(),
      end: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db.insert("reports", {
      ...args,
      userId,
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    return await ctx.db
      .query("reports")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(10);
  },
});

export const getById = query({
  args: { id: v.id("reports") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const report = await ctx.db.get(args.id);
    if (!report || report.userId !== userId) return null;

    return report;
  },
});
