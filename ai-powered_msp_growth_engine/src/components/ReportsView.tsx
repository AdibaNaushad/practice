import { useState } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function ReportsView() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  
  const reports = useQuery(api.reports.list) || [];
  const generateReport = useAction(api.reports.generate);

  const handleGenerateReport = async (type: "financial" | "client" | "growth") => {
    setIsGenerating(true);
    try {
      const now = Date.now();
      const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000);
      
      const result = await generateReport({
        type,
        period: { start: thirtyDaysAgo, end: now }
      });
      
      toast.success("Report generated successfully!");
      setSelectedReport(result);
    } catch (error) {
      toast.error("Failed to generate report");
    } finally {
      setIsGenerating(false);
    }
  };

  const reportTypes = [
    {
      id: "financial",
      name: "Financial Performance",
      description: "Comprehensive analysis of revenue, expenses, and profitability",
      icon: "💰",
      color: "from-green-500 to-emerald-500"
    },
    {
      id: "client",
      name: "Client Performance",
      description: "Client portfolio analysis and relationship insights",
      icon: "👥",
      color: "from-blue-500 to-cyan-500"
    },
    {
      id: "growth",
      name: "Growth Strategy",
      description: "Strategic recommendations and growth opportunities",
      icon: "📈",
      color: "from-purple-500 to-pink-500"
    }
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">AI Reports</h2>
        <p className="text-gray-400">Generate comprehensive business reports with AI insights</p>
      </div>

      {selectedReport ? (
        <ReportViewer report={selectedReport} onBack={() => setSelectedReport(null)} />
      ) : (
        <>
          {/* Generate New Report */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-white mb-4">Generate New Report</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reportTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => handleGenerateReport(type.id as any)}
                  disabled={isGenerating}
                  className={`p-6 bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl hover:border-purple-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-left`}
                >
                  <div className="flex items-center mb-4">
                    <div className={`w-12 h-12 bg-gradient-to-r ${type.color} rounded-lg flex items-center justify-center text-2xl mr-4`}>
                      {type.icon}
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-white">{type.name}</h4>
                      <p className="text-gray-400 text-sm">{type.description}</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <span className="text-purple-400 font-medium">
                      {isGenerating ? "Generating..." : "Generate Report"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Reports */}
          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Recent Reports</h3>
            {reports.length === 0 ? (
              <div className="text-center py-12 bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl">
                <div className="text-6xl mb-4">📊</div>
                <h4 className="text-lg font-semibold text-white mb-2">No reports yet</h4>
                <p className="text-gray-400">Generate your first AI report to get started</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {reports.map((report) => (
                  <ReportCard
                    key={report._id}
                    report={report}
                    onClick={() => setSelectedReport(report)}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ReportCard({ report, onClick }: { report: any; onClick: () => void }) {
  const getTypeConfig = (type: string) => {
    switch (type) {
      case "financial":
        return { icon: "💰", color: "text-green-400", bgColor: "bg-green-500/10 border-green-500/20" };
      case "client":
        return { icon: "👥", color: "text-blue-400", bgColor: "bg-blue-500/10 border-blue-500/20" };
      case "growth":
        return { icon: "📈", color: "text-purple-400", bgColor: "bg-purple-500/10 border-purple-500/20" };
      default:
        return { icon: "📊", color: "text-gray-400", bgColor: "bg-gray-500/10 border-gray-500/20" };
    }
  };

  const config = getTypeConfig(report.type);

  return (
    <button
      onClick={onClick}
      className={`p-6 bg-black/20 backdrop-blur-xl border rounded-xl hover:border-opacity-40 transition-all text-left w-full ${config.bgColor}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h4 className="text-lg font-semibold text-white">{report.title}</h4>
            <span className={`text-sm capitalize ${config.color}`}>{report.type} Report</span>
          </div>
        </div>
      </div>

      <p className="text-gray-400 text-sm mb-4 line-clamp-2">
        {report.content.split('\n')[0].replace('#', '').trim()}
      </p>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Generated {new Date(report._creationTime).toLocaleDateString()}</span>
        <span className="text-purple-400">View Report →</span>
      </div>
    </button>
  );
}

function ReportViewer({ report, onBack }: { report: any; onBack: () => void }) {
  const handleExport = () => {
    const element = document.createElement("a");
    const file = new Blob([report.content], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${report.title.replace(/\s+/g, '_')}.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    toast.success("Report exported successfully!");
  };

  return (
    <div className="bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl">
      {/* Header */}
      <div className="p-6 border-b border-purple-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={onBack}
              className="text-gray-400 hover:text-white transition-colors"
            >
              ← Back
            </button>
            <div>
              <h3 className="text-xl font-semibold text-white">{report.title}</h3>
              <p className="text-gray-400 text-sm">
                Generated {new Date(report._creationTime).toLocaleDateString()}
              </p>
            </div>
          </div>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
          >
            Export Report
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="prose prose-invert max-w-none">
          <div className="whitespace-pre-wrap text-gray-300 leading-relaxed">
            {report.content}
          </div>
        </div>
      </div>
    </div>
  );
}
