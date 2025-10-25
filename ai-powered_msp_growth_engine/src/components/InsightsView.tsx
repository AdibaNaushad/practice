import { useState } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function InsightsView() {
  const [selectedType, setSelectedType] = useState<string>("all");
  const insights = useQuery(api.insights.list, {}) || [];
  const generateInsight = useAction(api.insights.generateInsight);
  const [isGenerating, setIsGenerating] = useState(false);

  const filteredInsights = selectedType === "all" 
    ? insights 
    : insights.filter(insight => insight.type === selectedType);

  const handleGenerateInsight = async () => {
    setIsGenerating(true);
    try {
      await generateInsight({ prompt: "Generate new business insight" });
      toast.success("New AI insight generated!");
    } catch (error) {
      toast.error("Failed to generate insight");
    } finally {
      setIsGenerating(false);
    }
  };

  const insightTypes = [
    { id: "all", name: "All Insights", icon: "🧠" },
    { id: "profitability", name: "Profitability", icon: "💰" },
    { id: "trend", name: "Trends", icon: "📈" },
    { id: "recommendation", name: "Recommendations", icon: "💡" },
    { id: "alert", name: "Alerts", icon: "⚠️" },
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">AI Insights</h2>
          <p className="text-gray-400">AI-powered business intelligence and recommendations</p>
        </div>
        <button
          onClick={handleGenerateInsight}
          disabled={isGenerating}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? "Generating..." : "🧠 Generate Insight"}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 mb-8 overflow-x-auto">
        {insightTypes.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
              selectedType === type.id
                ? "bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-white"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <span>{type.icon}</span>
            <span>{type.name}</span>
          </button>
        ))}
      </div>

      {/* Insights Grid */}
      {filteredInsights.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🧠</div>
          <h3 className="text-xl font-semibold text-white mb-2">No insights yet</h3>
          <p className="text-gray-400 mb-6">Generate your first AI insight to get started</p>
          <button
            onClick={handleGenerateInsight}
            disabled={isGenerating}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all disabled:opacity-50"
          >
            {isGenerating ? "Generating..." : "Generate First Insight"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredInsights.map((insight) => (
            <InsightCard key={insight._id} insight={insight} />
          ))}
        </div>
      )}
    </div>
  );
}

function InsightCard({ insight }: { insight: any }) {
  const getTypeConfig = (type: string) => {
    switch (type) {
      case "profitability":
        return { icon: "💰", color: "green", bgColor: "bg-green-500/10 border-green-500/20" };
      case "trend":
        return { icon: "📈", color: "blue", bgColor: "bg-blue-500/10 border-blue-500/20" };
      case "recommendation":
        return { icon: "💡", color: "yellow", bgColor: "bg-yellow-500/10 border-yellow-500/20" };
      case "alert":
        return { icon: "⚠️", color: "red", bgColor: "bg-red-500/10 border-red-500/20" };
      default:
        return { icon: "🧠", color: "purple", bgColor: "bg-purple-500/10 border-purple-500/20" };
    }
  };

  const config = getTypeConfig(insight.type);
  const confidenceColor = insight.confidence >= 0.8 ? "text-green-400" : 
                         insight.confidence >= 0.6 ? "text-yellow-400" : "text-red-400";

  return (
    <div className={`bg-black/20 backdrop-blur-xl border rounded-xl p-6 hover:border-opacity-40 transition-all ${config.bgColor}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h3 className="text-lg font-semibold text-white">{insight.title}</h3>
            <span className="text-xs text-gray-400 capitalize">{insight.type}</span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-sm font-medium ${confidenceColor}`}>
            {(insight.confidence * 100).toFixed(0)}%
          </div>
          <div className="text-xs text-gray-400">Confidence</div>
        </div>
      </div>

      <p className="text-gray-300 leading-relaxed mb-4">{insight.content}</p>

      <div className="flex items-center justify-between">
        <div className="text-xs text-gray-400">
          {new Date(insight._creationTime).toLocaleDateString()}
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-16 h-1 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                insight.confidence >= 0.8 ? "bg-green-400" :
                insight.confidence >= 0.6 ? "bg-yellow-400" : "bg-red-400"
              }`}
              style={{ width: `${insight.confidence * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
