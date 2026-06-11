import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Search } from "lucide-react";
import { Link, useParams } from "wouter";
import { useState } from "react";
import { format } from "date-fns";

export default function LeadsTable() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const automationId = id ? parseInt(id) : 0;
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(0);

  const { data: leadsData, isLoading } = trpc.lead.list.useQuery(
    { automationId, limit: 50, offset: page * 50 },
    { enabled: !!user && automationId > 0 }
  );

  const { data: automation } = trpc.automation.getById.useQuery(
    { automationId },
    { enabled: !!user && automationId > 0 }
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const filteredLeads = leadsData?.leads?.filter(lead =>
    lead.leadId.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="gap-2 mb-4">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-slate-900">Synced Leads</h1>
          <p className="text-slate-600 mt-2">{automation?.leadFormName || "Lead Form"}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-8 py-12">
        {/* Search Bar */}
        <Card className="mb-8 p-4 bg-white border-slate-200">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search by Lead ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-0 focus:ring-0 focus:outline-none"
            />
          </div>
        </Card>

        {/* Leads Table */}
        <Card className="bg-white border-slate-200 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-slate-600">No leads found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Lead ID</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Temperature</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead, idx) => (
                    <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">{lead.leadId}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {(lead.leadData as any)?.field_data?.find((f: any) => f.name === "full_name")?.values?.[0] || "-"}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {(lead.leadData as any)?.field_data?.find((f: any) => f.name === "email")?.values?.[0] || "-"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          lead.status === "New"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          lead.temperature === "Cold"
                            ? "bg-slate-100 text-slate-700"
                            : lead.temperature === "Warm"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-red-100 text-red-700"
                        }`}>
                          {lead.temperature}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {format(new Date(lead.createdAt), "MMM d, yyyy")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {(leadsData?.total || 0) > 50 && (
            <div className="border-t border-slate-200 px-6 py-4 flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Showing {page * 50 + 1} to {Math.min((page + 1) * 50, leadsData?.total || 0)} of {leadsData?.total || 0} leads
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage(Math.max(0, page - 1))}
                  disabled={page === 0}
                  className="border-slate-300"
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setPage(page + 1)}
                  disabled={(page + 1) * 50 >= (leadsData?.total || 0)}
                  className="border-slate-300"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
