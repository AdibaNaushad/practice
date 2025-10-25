import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

export function FinanceView() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [transactionType, setTransactionType] = useState<"income" | "expense">("income");
  
  const transactions = useQuery(api.transactions.list, { limit: 20 }) || [];
  const financialSummary = useQuery(api.transactions.getFinancialSummary);
  const clients = useQuery(api.clients.list) || [];
  const createTransaction = useMutation(api.transactions.create);

  const [formData, setFormData] = useState({
    clientId: "",
    category: "",
    amount: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTransaction({
        clientId: formData.clientId ? formData.clientId as any : undefined,
        type: transactionType,
        category: formData.category,
        amount: parseFloat(formData.amount),
        description: formData.description,
        date: new Date(formData.date).getTime(),
      });
      toast.success("Transaction added successfully!");
      setFormData({ clientId: "", category: "", amount: "", description: "", date: new Date().toISOString().split('T')[0] });
      setShowAddForm(false);
    } catch (error) {
      toast.error("Failed to add transaction");
    }
  };

  const expenseCategories = [
    "Cloud Infrastructure", "Software Licenses", "Marketing", "Salaries", 
    "Office Expenses", "Equipment", "Training", "Other"
  ];

  const incomeCategories = [
    "Managed Services", "Consulting", "Project Work", "Support Contracts",
    "Cloud Services", "Security Services", "Other"
  ];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">Financial Tracker</h2>
          <p className="text-gray-400">Track income, expenses, and profitability with AI insights</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
        >
          + Add Transaction
        </button>
      </div>

      {/* Financial Summary Cards */}
      {financialSummary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <SummaryCard
            title="Total Revenue"
            value={`₹${financialSummary.totalIncome.toLocaleString()}`}
            icon="💰"
            color="green"
          />
          <SummaryCard
            title="Total Expenses"
            value={`₹${financialSummary.totalExpenses.toLocaleString()}`}
            icon="💸"
            color="red"
          />
          <SummaryCard
            title="Net Profit"
            value={`₹${financialSummary.netProfit.toLocaleString()}`}
            icon="📈"
            color={financialSummary.netProfit >= 0 ? "green" : "red"}
          />
          <SummaryCard
            title="Profit Margin"
            value={`${financialSummary.profitMargin.toFixed(1)}%`}
            icon="🎯"
            color={financialSummary.profitMargin >= 20 ? "green" : financialSummary.profitMargin >= 10 ? "yellow" : "red"}
          />
        </div>
      )}

      {/* Add Transaction Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-800 border border-purple-500/20 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold text-white mb-4">Add Transaction</h3>
            
            {/* Transaction Type Toggle */}
            <div className="flex mb-4 bg-slate-700 rounded-lg p-1">
              <button
                type="button"
                onClick={() => setTransactionType("income")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                  transactionType === "income"
                    ? "bg-green-500 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Income
              </button>
              <button
                type="button"
                onClick={() => setTransactionType("expense")}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                  transactionType === "expense"
                    ? "bg-red-500 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Expense
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <select
                value={formData.clientId}
                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                className="w-full px-4 py-3 bg-slate-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="">Select Client (Optional)</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.company}
                  </option>
                ))}
              </select>

              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-3 bg-slate-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                required
              >
                <option value="">Select Category</option>
                {(transactionType === "income" ? incomeCategories : expenseCategories).map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <input
                type="number"
                step="0.01"
                placeholder="Amount"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-4 py-3 bg-slate-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
                required
              />

              <input
                type="text"
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 bg-slate-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
                required
              />

              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-4 py-3 bg-slate-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                required
              />

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
                >
                  Add Transaction
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 px-4 py-3 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="bg-black/20 backdrop-blur-xl border border-purple-500/20 rounded-xl p-6">
        <h3 className="text-xl font-semibold text-white mb-6">Recent Transactions</h3>
        
        {transactions.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">💰</div>
            <p className="text-gray-400">No transactions yet. Add your first transaction to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <TransactionRow key={transaction._id} transaction={transaction} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }: any) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case "green":
        return "text-green-400 border-green-500/30";
      case "red":
        return "text-red-400 border-red-500/30";
      case "yellow":
        return "text-yellow-400 border-yellow-500/30";
      default:
        return "text-purple-400 border-purple-500/30";
    }
  };

  return (
    <div className={`bg-black/20 backdrop-blur-xl border rounded-xl p-6 ${getColorClasses(color)}`}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl">{icon}</span>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-gray-400 text-sm">{title}</div>
    </div>
  );
}

function TransactionRow({ transaction }: { transaction: any }) {
  const isIncome = transaction.type === "income";
  
  return (
    <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-purple-500/10 hover:border-purple-500/20 transition-all">
      <div className="flex items-center space-x-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          isIncome ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
        }`}>
          {isIncome ? "↗️" : "↙️"}
        </div>
        <div>
          <h4 className="font-medium text-white">{transaction.description}</h4>
          <div className="flex items-center space-x-2 text-sm text-gray-400">
            <span>{transaction.category}</span>
            {transaction.clientName && (
              <>
                <span>•</span>
                <span>{transaction.clientName}</span>
              </>
            )}
          </div>
        </div>
      </div>
      
      <div className="text-right">
        <div className={`font-semibold ${isIncome ? "text-green-400" : "text-red-400"}`}>
          {isIncome ? "+" : "-"}₹{transaction.amount.toLocaleString()}
        </div>
        <div className="text-gray-400 text-sm">
          {new Date(transaction.date).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}
