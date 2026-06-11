import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Plus, TrendingUp, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { useEffect } from "react";

export default function Dashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const { data: overview, isLoading } = trpc.dashboard.getOverview.useQuery(undefined, {
    enabled: !!user,
  });

  const logout = trpc.auth.logout.useMutation({
    onSuccess: () => {
      utils.auth.me.invalidate();
      navigate("/login");
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="space-y-8">
            <Skeleton className="h-12 w-64" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hasAutomations = (overview?.automationCount || 0) > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-slate-900">Meta Lead Automation</h1>
              <p className="text-slate-600 mt-2">Welcome back, {user?.name || user?.email}</p>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/setup">
                <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4" />
                  New Automation
                </Button>
              </Link>
              <Button
                variant="outline"
                className="gap-2 border-slate-300 text-slate-600 hover:text-slate-900"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-8 py-12">
        {!hasAutomations ? (
          // Empty State
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-6">
              <TrendingUp className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Get Started</h2>
            <p className="text-slate-600 mb-8 max-w-md mx-auto">
              Create your first automation to start syncing Meta Lead Ads to Google Sheets automatically.
            </p>
            <Link href="/setup">
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4" />
                Create Your First Automation
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Active Automations</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{overview?.automationCount || 0}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Total Leads Synced</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">{overview?.totalLeads || 0}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Last 24 Hours</p>
                    <p className="text-3xl font-bold text-slate-900 mt-2">
                      {overview?.recentActivity?.filter(a => {
                        const date = new Date(a.createdAt);
                        const now = new Date();
                        return (now.getTime() - date.getTime()) < 24 * 60 * 60 * 1000;
                      }).length || 0}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </Card>
            </div>

            {/* Automations List */}
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">Your Automations</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {overview?.automations?.map(automation => (
                  <Link key={automation.id} href={`/automation/${automation.id}`}>
                    <Card className="p-6 bg-white border-slate-200 hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer group">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {automation.leadFormName || "Lead Form"}
                          </h3>
                          <p className="text-sm text-slate-600 mt-1">
                            {automation.spreadsheetName || "Google Sheet"}
                          </p>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                          automation.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {automation.isActive ? "Active" : "Inactive"}
                        </div>
                      </div>
                      <div className="flex items-center text-blue-600 group-hover:translate-x-1 transition-transform">
                        <span className="text-sm font-medium">View Details</span>
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            {overview?.recentActivity && overview.recentActivity.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Recent Activity</h2>
                <Card className="bg-white border-slate-200 overflow-hidden">
                  <div className="divide-y divide-slate-200">
                    {overview.recentActivity.slice(0, 5).map((activity, idx) => (
                      <div key={idx} className="p-4 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              Lead ID: {activity.leadId}
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              {format(new Date(activity.createdAt), "MMM d, yyyy 'at' h:mm a")}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              activity.status === "New"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-slate-100 text-slate-700"
                            }`}>
                              {activity.status}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              activity.temperature === "Cold"
                                ? "bg-slate-100 text-slate-700"
                                : activity.temperature === "Warm"
                                ? "bg-orange-100 text-orange-700"
                                : "bg-red-100 text-red-700"
                            }`}>
                              {activity.temperature}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
