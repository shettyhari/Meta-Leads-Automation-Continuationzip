import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Copy, Check, Settings, Zap, AlertCircle, Trash2 } from "lucide-react";
import { Link, useParams, useLocation } from "wouter";
import { useState } from "react";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export default function AutomationSettings() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { id } = useParams<{ id: string }>();
  const automationId = id ? parseInt(id) : 0;
  const [copiedUrl, setCopiedUrl] = useState(false);

  const { data: automation, isLoading } = trpc.automation.getById.useQuery(
    { automationId },
    { enabled: !!user && automationId > 0 }
  );

  const { data: mappings } = trpc.fieldMapping.getByAutomationId.useQuery(
    { automationId },
    { enabled: !!user && automationId > 0 }
  );

  const { data: leadsData } = trpc.lead.list.useQuery(
    { automationId, limit: 1, offset: 0 },
    { enabled: !!user && automationId > 0 }
  );

  const updateAutomation = trpc.automation.update.useMutation();
  const deleteAutomation = trpc.automation.delete.useMutation();

  const handleToggleActive = async () => {
    try {
      await updateAutomation.mutateAsync({
        automationId,
        updates: {
          isActive: !automation?.isActive,
        },
      });
      toast.success(automation?.isActive ? "Automation paused" : "Automation resumed");
    } catch (error) {
      toast.error("Failed to update automation");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteAutomation.mutateAsync({ automationId });
      toast.success("Automation deleted");
      navigate("/dashboard");
    } catch (error) {
      toast.error("Failed to delete automation");
    }
  };

  const handleCopyWebhookUrl = () => {
    const webhookUrl = automation?.webhookUrl || "";
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!automation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/dashboard">
            <Button variant="ghost" className="gap-2 mb-4">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
          <Card className="bg-white border-slate-200 p-12 text-center">
            <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Automation Not Found</h2>
            <p className="text-slate-600">The automation you're looking for doesn't exist.</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-8 py-8">
          <Link href="/dashboard">
            <Button variant="ghost" className="gap-2 mb-4">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Automation Settings</h1>
              <p className="text-slate-600 mt-2">{automation.leadFormName || "Lead Form"}</p>
            </div>
            <div className={`px-4 py-2 rounded-full text-sm font-medium ${
              automation.isActive
                ? "bg-green-100 text-green-700"
                : "bg-slate-100 text-slate-700"
            }`}>
              {automation.isActive ? "Active" : "Inactive"}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-8 py-12">
        <div className="space-y-8">
          {/* Configuration Card */}
          <Card className="bg-white border-slate-200 p-8">
            <div className="flex items-center gap-3 mb-6">
              <Settings className="w-6 h-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-slate-900">Configuration</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label className="text-slate-900 font-medium">Lead Form</Label>
                <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-slate-900 font-medium">{automation.leadFormName || "Unknown"}</p>
                  <p className="text-xs text-slate-600 mt-1 font-mono">{automation.leadFormId}</p>
                </div>
              </div>

              <div>
                <Label className="text-slate-900 font-medium">Google Spreadsheet</Label>
                <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-slate-900 font-medium">{automation.spreadsheetName || "Unknown"}</p>
                  <p className="text-xs text-slate-600 mt-1 font-mono">{automation.spreadsheetId}</p>
                </div>
              </div>

              <div>
                <Label className="text-slate-900 font-medium">Worksheet</Label>
                <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-slate-900 font-medium">{automation.worksheetName || "Unknown"}</p>
                </div>
              </div>

              <div>
                <Label className="text-slate-900 font-medium">Leads Synced</Label>
                <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-slate-900 font-medium">{leadsData?.total || 0}</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Webhook Configuration */}
          <Card className="bg-white border-slate-200 p-8">
            <div className="flex items-center gap-3 mb-6">
              <Zap className="w-6 h-6 text-amber-600" />
              <h2 className="text-2xl font-bold text-slate-900">Webhook Configuration</h2>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-slate-900 font-medium">Webhook URL</Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={automation.webhookUrl || ""}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyWebhookUrl}
                    className="flex-shrink-0"
                  >
                    {copiedUrl ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Label className="text-slate-900 font-medium">Verification Status</Label>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    automation.webhookVerified
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    {automation.webhookVerified ? "Verified" : "Not Verified"}
                  </div>
                </div>
                <p className="text-sm text-slate-600">
                  {automation.webhookVerified
                    ? "Your webhook is verified and ready to receive leads."
                    : "Configure this webhook URL in your Meta app settings to start receiving leads."}
                </p>
              </div>
            </div>
          </Card>

          {/* Field Mappings */}
          {mappings && mappings.length > 0 && (
            <Card className="bg-white border-slate-200 p-8">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">Field Mappings</h2>
              <div className="space-y-3">
                {mappings.map((mapping, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-900">{mapping.metaFieldLabel || mapping.metaFieldName}</p>
                      <p className="text-xs text-slate-600 font-mono">{mapping.metaFieldName}</p>
                    </div>
                    <div className="text-slate-400">→</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-900">{mapping.sheetColumnName}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Actions */}
          <Card className="bg-white border-slate-200 p-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Actions</h2>
            <div className="space-y-3">
              <Button
                onClick={handleToggleActive}
                disabled={updateAutomation.isPending}
                className={`w-full ${automation.isActive ? "bg-amber-600 hover:bg-amber-700" : "bg-green-600 hover:bg-green-700"}`}
              >
                {automation.isActive ? "Pause Automation" : "Resume Automation"}
              </Button>

              <Link href={`/leads/${automationId}`}>
                <Button variant="outline" className="w-full border-slate-300">
                  View Synced Leads
                </Button>
              </Link>

              <Link href={`/errors/${automationId}`}>
                <Button variant="outline" className="w-full border-slate-300">
                  View Error Log
                </Button>
              </Link>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="w-full">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Automation
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Delete Automation</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this automation? This action cannot be undone. All associated data will be deleted.
                  </AlertDialogDescription>
                  <div className="flex gap-3 justify-end">
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={deleteAutomation.isPending}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Delete
                    </AlertDialogAction>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
