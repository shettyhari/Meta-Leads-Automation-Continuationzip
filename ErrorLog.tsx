import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, AlertTriangle, Copy, Check } from "lucide-react";
import { Link, useParams } from "wouter";
import { useState } from "react";
import { format } from "date-fns";

export default function ErrorLog() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const automationId = id ? parseInt(id) : 0;
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const { data: errorsData, isLoading } = trpc.errorLog.list.useQuery(
    { automationId, limit: 20, offset: page * 20 },
    { enabled: !!user && automationId > 0 }
  );

  const { data: automation } = trpc.automation.getById.useQuery(
    { automationId },
    { enabled: !!user && automationId > 0 }
  );

  const handleCopyPayload = (id: number, payload: string) => {
    navigator.clipboard.writeText(payload);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const errors = errorsData?.logs || [];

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
          <h1 className="text-3xl font-bold text-slate-900">Error Log</h1>
          <p className="text-slate-600 mt-2">{automation?.leadFormName || "Lead Form"}</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-8 py-12">
        {errors.length === 0 ? (
          <Card className="bg-white border-slate-200 p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">No Errors</h2>
            <p className="text-slate-600">Your automation is running smoothly with no errors.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {errors.map((error, idx) => (
              <Card key={idx} className="bg-white border-slate-200 p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <h3 className="font-semibold text-slate-900 break-words">{error.errorMessage}</h3>
                        <p className="text-sm text-slate-600 mt-1">
                          {format(new Date(error.createdAt), "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                      {error.leadId && (
                        <div className="flex-shrink-0 px-3 py-1 bg-slate-100 rounded-full">
                          <p className="text-xs font-medium text-slate-700">Lead: {error.leadId}</p>
                        </div>
                      )}
                    </div>

                    {/* Error Details */}
                    <div className="space-y-3">
                      {error.errorStack && (
                        <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                          <p className="text-xs font-medium text-slate-700 mb-2">Stack Trace</p>
                          <pre className="text-xs text-slate-600 overflow-x-auto whitespace-pre-wrap break-words">
                            {error.errorStack}
                          </pre>
                        </div>
                      )}

                      {error.rawPayload && (
                        <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-slate-700">Raw Payload</p>
                            <button
                              onClick={() => handleCopyPayload(error.id, error.rawPayload || "")}
                              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 transition-colors"
                            >
                              {copiedId === error.id ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  Copy
                                </>
                              )}
                            </button>
                          </div>
                          <pre className="text-xs text-slate-600 overflow-x-auto whitespace-pre-wrap break-words max-h-48">
                            {error.rawPayload || ""}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}

            {/* Pagination */}
            {(errorsData?.total || 0) > 20 && (
              <div className="flex items-center justify-between pt-4">
                <p className="text-sm text-slate-600">
                  Showing {page * 20 + 1} to {Math.min((page + 1) * 20, errorsData?.total || 0)} of {errorsData?.total || 0} errors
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
                    disabled={(page + 1) * 20 >= (errorsData?.total || 0)}
                    className="border-slate-300"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
