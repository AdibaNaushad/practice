import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { ClientsView } from "./ClientsView";
import { FinanceView } from "./FinanceView";
import { InsightsView } from "./InsightsView";
import { ChatView } from "./ChatView";
import { ReportsView } from "./ReportsView";

type View = "overview" | "clients" | "finance" | "insights" | "chat" | "reports";

export function Dashboard() {
  const [activeView, setActiveView] = useState<View>("overview");
  const clients = useQuery(api.clients.list) || [];
  const financialSummary = useQuery(api.transactions.getFinancialSummary);
  const insights = useQuery(api.insights.list, {}) || [];

  const navigation = [
    { id: "overview", name: "Overview", icon: "📊" },
    { id: "clients", name: "Clients", icon: "👥" },
    { id: "finance", name: "Finance", icon: "💰" },
    { id: "insights", name: "AI Insights", icon: "🧠" },
    { id: "chat", name: "AI Assistant", icon: "💬" },
    { id: "reports", name: "Reports", icon: "📈" },
  ];

  const renderView = () => {
    switch (activeView) {
      case "clients":
        return <ClientsView />;
      case "finance":
        return <FinanceView />;
      case "insights":
        return <InsightsView />;
      case "chat":
        return <ChatView />;
      case "reports":
        return <ReportsView />;
      default:
        return <OverviewView clients={clients} financialSummary={financialSummary} insights={insights} />;
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Sidebar */}
      <div className="w-64 bg-black/20 backdrop-blur-xl border-r border-purple-500/20">
        <nav className="p-4 space-y-2">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id as View)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                activeView === item.id
                  ? "bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-white"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.name}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {renderView()}
      </div>
    </div>
  );
}

function OverviewView({ clients, financialSummary, insights }: any) {
  const activeClients = clients.filter((c: any) => c.status === "active").length;
  const totalRevenue = financialSummary?.totalIncome || 0;
  const netProfit = financialSummary?.netProfit || 0;
  const profitMargin = financialSummary?.profitMargin || 0;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Dashboard Overview</h2>
        <p className="text-gray-400">AI-powered insights for your MSP business</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard
          title="Active Clients"
          value={activeClients.toString()}
          icon="👥"
          trend="+12%"
          trendUp={true}
        />
        <MetricCard
          title="Total Revenue"
          value={`₹${totalRevenue.toLocaleString()}`}
          icon="💰"
          trend="+8%"
          trendUp={true}
        />
        <MetricCard
          title="Net Profit"
          value={`₹${netProfit.toLocaleString()}`}
          icon="📈"
          trend="+15%"
          trendUp={true}
        />
        <MetricCard
          title="Profit Margin"
          value={`${profitMargin.toFixed(1)}%`}
          icon="🎯"
          trend="+3%"
          trendUp={true}
        />
      </div>

      {/* Recent Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
            <span className="mr-2">🧠</span>
            Latest AI Insights
          </h3>
          <div className="space-y-4">
            {insights.slice(0, 3).map((insight: any) => (
              <div key={insight._id} className="p-4 bg-white/5 rounded-lg border border-purple-500/10">
                <h4 className="font-medium text-white mb-1">{insight.title}</h4>
                <p className="text-gray-400 text-sm">{insight.content}</p>
                <div className="flex items-center mt-2">
                  <span className="text-xs text-purple-400">
                    Confidence: {(insight.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
            <span className="mr-2">⭐</span>
            Top Performing Clients
          </h3>
          <div className="space-y-4">
            {clients
              .sort((a: any, b: any) => b.roi - a.roi)
              .slice(0, 3)
              .map((client: any) => (
                <div key={client._id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-purple-500/10">
                  <div>
                    <h4 className="font-medium text-white">{client.company}</h4>
                    <p className="text-gray-400 text-sm">{client.name}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-green-400 font-semibold">{client.roi.toFixed(1)}% ROI</div>
                    <div className="text-gray-400 text-sm">₹{client.totalRevenue.toLocaleString()}</div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon, trend, trendUp }: any) {
  return (
    <div className="bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl">{icon}</span>
        <span className={`text-sm font-medium ${trendUp ? "text-green-400" : "text-red-400"}`}>
          {trend}
        </span>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-gray-400 text-sm">{title}</div>
    </div>
  );
}
