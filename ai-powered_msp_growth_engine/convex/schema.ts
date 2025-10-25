import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Client Management
  clients: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    company: v.string(),
    industry: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive"), v.literal("prospect")),
    totalRevenue: v.number(),
    totalCosts: v.number(),
    profitabilityScore: v.number(),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_profitability", ["profitabilityScore"]),

  // Projects and Contracts
  projects: defineTable({
    clientId: v.id("clients"),
    name: v.string(),
    description: v.optional(v.string()),
    value: v.number(),
    startDate: v.number(),
    endDate: v.optional(v.number()),
    status: v.union(v.literal("active"), v.literal("completed"), v.literal("paused")),
    userId: v.id("users"),
  })
    .index("by_client", ["clientId"])
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // Financial Transactions
  transactions: defineTable({
    clientId: v.optional(v.id("clients")),
    projectId: v.optional(v.id("projects")),
    type: v.union(v.literal("income"), v.literal("expense")),
    category: v.string(),
    amount: v.number(),
    description: v.string(),
    date: v.number(),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_type", ["type"])
    .index("by_date", ["date"]),

  // AI-Generated Insights
  insights: defineTable({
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
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_client", ["clientId"])
    .index("by_type", ["type"]),

  // AI Agents and Automation
  agents: defineTable({
    name: v.string(),
    description: v.string(),
    category: v.string(),
    isActive: v.boolean(),
    config: v.object({
      threshold: v.optional(v.number()),
      frequency: v.optional(v.string()),
      targets: v.optional(v.array(v.string())),
    }),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_active", ["isActive"]),

  // Generated Reports
  reports: defineTable({
    title: v.string(),
    type: v.union(v.literal("financial"), v.literal("client"), v.literal("growth")),
    content: v.string(),
    period: v.object({
      start: v.number(),
      end: v.number(),
    }),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"])
    .index("by_type", ["type"]),

  // Chat History
  chatMessages: defineTable({
    message: v.string(),
    response: v.string(),
    context: v.optional(v.object({
      clientId: v.optional(v.id("clients")),
      type: v.optional(v.string()),
    })),
    userId: v.id("users"),
  })
    .index("by_user", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
