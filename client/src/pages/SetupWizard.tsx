import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, ExternalLink, Loader2, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";

type Step = "meta-connect" | "meta-select" | "google-connect" | "google-select" | "field-mapping" | "complete";

const STEPS: { id: Step; title: string; description: string }[] = [
  { id: "meta-connect", title: "Connect Meta Account", description: "Authorize your Facebook account" },
  { id: "meta-select", title: "Select Lead Form", description: "Choose your Facebook Page and Lead Form" },
  { id: "google-connect", title: "Connect Google Account", description: "Authorize your Google account" },
  { id: "google-select", title: "Select Google Sheet", description: "Choose your target spreadsheet" },
  { id: "field-mapping", title: "Map Fields", description: "Map Meta fields to Google Sheet columns" },
  { id: "complete", title: "Complete", description: "Your automation is ready" },
];

export default function SetupWizard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [location, navigate] = useLocation();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const [currentStep, setCurrentStep] = useState<Step>("meta-connect");
  
  // Selection state
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [selectedFormId, setSelectedFormId] = useState<string>("");
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState<string>("");
  const [selectedWorksheetId, setSelectedWorksheetId] = useState<string>("");
  const [mappings, setMappings] = useState<any[]>([]);

  // Queries
  const { data: metaToken } = trpc.oauth.getMetaToken.useQuery();
  const { data: googleToken } = trpc.oauth.getGoogleToken.useQuery();
  const { data: metaAuthUrl } = trpc.oauth.getMetaAuthUrl.useQuery();
  const { data: googleAuthUrl } = trpc.oauth.getGoogleAuthUrl.useQuery();
  
  const { data: forms, isLoading: isLoadingForms } = trpc.external.getMetaLeadForms.useQuery(
    { pageId: metaToken?.pageId || "" },
    { enabled: !!metaToken?.pageId && currentStep === "meta-select" }
  );
  
  const { data: spreadsheets, isLoading: isLoadingSpreadsheets } = trpc.external.getGoogleSpreadsheets.useQuery(
    undefined,
    { enabled: !!googleToken && currentStep === "google-select" }
  );
  
  const { data: worksheets, isLoading: isLoadingWorksheets } = trpc.external.getGoogleWorksheets.useQuery(
    { spreadsheetId: selectedSpreadsheetId },
    { enabled: !!selectedSpreadsheetId && currentStep === "google-select" }
  );
  
  const { data: formFields, isLoading: isLoadingFields } = trpc.external.getMetaLeadFormFields.useQuery(
    { formId: selectedFormId },
    { enabled: !!selectedFormId && currentStep === "field-mapping" }
  );

  // Mutations
  const createAutomation = trpc.automation.create.useMutation();
  const saveMappings = trpc.fieldMapping.save.useMutation();

  // Check for connection status from URL
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("meta") === "connected") {
      setCurrentStep("meta-select");
      toast.success("Meta account connected!");
    } else if (searchParams.get("google") === "connected") {
      setCurrentStep("google-select");
      toast.success("Google account connected!");
    }
  }, [location]);

  // Auto-generate mappings when fields are loaded
  useEffect(() => {
    if (formFields && formFields.length > 0) {
      const initialMappings = formFields.map((field: any) => ({
        metaFieldName: field.name,
        metaFieldLabel: field.label || field.name,
        sheetColumnName: field.label || field.name,
        isCustom: false
      }));
      setMappings(initialMappings);
    }
  }, [formFields]);

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep);
  const currentStepData = STEPS[currentStepIndex];

  const handleNext = async () => {
    if (currentStep === "meta-connect" && !metaToken) {
      toast.error("Please connect your Meta account first");
      return;
    }
    
    if (currentStep === "meta-select" && !selectedFormId) {
      toast.error("Please select a lead form");
      return;
    }
    
    if (currentStep === "google-connect" && !googleToken) {
      toast.error("Please connect your Google account first");
      return;
    }
    
    if (currentStep === "google-select" && !selectedWorksheetId) {
      toast.error("Please select a worksheet");
      return;
    }

    if (currentStep === "field-mapping") {
      try {
        const selectedForm = forms?.find((f: any) => f.id === selectedFormId);
        const selectedSheet = spreadsheets?.find((s: any) => s.id === selectedSpreadsheetId);

        const result = await createAutomation.mutateAsync({
          metaTokenId: metaToken!.id,
          googleTokenId: googleToken!.id,
          leadFormId: selectedFormId,
          leadFormName: selectedForm?.name,
          spreadsheetId: selectedSpreadsheetId,
          spreadsheetName: selectedSheet?.name,
          worksheetId: selectedWorksheetId,
          worksheetName: selectedWorksheetId,
        });

        const automationId = (result as any).insertId || (result as any).id;

        if (mappings.length > 0) {
          await saveMappings.mutateAsync({
            automationId,
            mappings: mappings,
          });
        }

        setCurrentStep("complete");
        return;
      } catch (error) {
        console.error("Automation creation error:", error);
        toast.error("Failed to create automation");
        return;
      }
    }

    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[currentStepIndex + 1].id);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStep(STEPS[currentStepIndex - 1].id);
    }
  };

  const handleComplete = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-8 py-6">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-slate-900">Setup Automation</h1>
          <p className="text-slate-600 mt-1">Configure your Meta Lead Ads to Google Sheets automation</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Steps Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-4">
              {STEPS.map((step, idx) => (
                <div
                  key={step.id}
                  className="flex items-start gap-4 cursor-pointer"
                  onClick={() => idx <= currentStepIndex && setCurrentStep(step.id)}
                >
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                    idx < currentStepIndex
                      ? "bg-green-100 text-green-700"
                      : idx === currentStepIndex
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}>
                    {idx < currentStepIndex ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${
                      idx <= currentStepIndex ? "text-slate-900" : "text-slate-600"
                    }`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card className="bg-white border-slate-200 p-8">
              {/* Meta Connect Step */}
              {currentStep === "meta-connect" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{currentStepData?.title}</h2>
                    <p className="text-slate-600">{currentStepData?.description}</p>
                  </div>

                  {metaToken ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                      <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-green-900">Meta Account Connected</h3>
                      <p className="text-green-700 mt-1">Connected to Page: {metaToken.pageName}</p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => window.location.href = metaAuthUrl?.url || "#"}
                      >
                        Reconnect Account
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-800">
                          Click the button below to authorize your Meta account. This will allow us to access your Facebook Pages and Lead Forms.
                        </p>
                      </div>
                      <Button 
                        className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg"
                        onClick={() => window.location.href = metaAuthUrl?.url || "#"}
                        disabled={!metaAuthUrl}
                      >
                        {metaAuthUrl ? (
                          <>Connect Facebook Account <ExternalLink className="ml-2 w-5 h-5" /></>
                        ) : (
                          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...</>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Meta Select Step */}
              {currentStep === "meta-select" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{currentStepData?.title}</h2>
                    <p className="text-slate-600">{currentStepData?.description}</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-slate-900 font-medium">Facebook Page</Label>
                      <div className="mt-2 p-4 border border-slate-200 rounded-lg bg-slate-50 font-medium text-slate-900">
                        {metaToken?.pageName || "No page connected"}
                      </div>
                    </div>

                    <div>
                      <Label className="text-slate-900 font-medium">Lead Form</Label>
                      {isLoadingForms ? (
                        <Skeleton className="h-10 w-full mt-2" />
                      ) : (
                        <Select value={selectedFormId} onValueChange={setSelectedFormId}>
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select a lead form" />
                          </SelectTrigger>
                          <SelectContent>
                            {forms?.map((form: any) => (
                              <SelectItem key={form.id} value={form.id}>
                                {form.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Google Connect Step */}
              {currentStep === "google-connect" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{currentStepData?.title}</h2>
                    <p className="text-slate-600">{currentStepData?.description}</p>
                  </div>

                  {googleToken ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
                      <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-green-900">Google Account Connected</h3>
                      <p className="text-green-700 mt-1">Ready to sync leads to your spreadsheets</p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => window.location.href = googleAuthUrl?.url || "#"}
                      >
                        Reconnect Account
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-800">
                          Connect your Google account to select the spreadsheet where you want to sync your leads.
                        </p>
                      </div>
                      <Button 
                        className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-lg"
                        onClick={() => window.location.href = googleAuthUrl?.url || "#"}
                        disabled={!googleAuthUrl}
                      >
                        {googleAuthUrl ? (
                          <>Connect Google Account <ExternalLink className="ml-2 w-5 h-5" /></>
                        ) : (
                          <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading...</>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Google Select Step */}
              {currentStep === "google-select" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{currentStepData?.title}</h2>
                    <p className="text-slate-600">{currentStepData?.description}</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-slate-900 font-medium">Google Spreadsheet</Label>
                      {isLoadingSpreadsheets ? (
                        <Skeleton className="h-10 w-full mt-2" />
                      ) : (
                        <Select value={selectedSpreadsheetId} onValueChange={setSelectedSpreadsheetId}>
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select a spreadsheet" />
                          </SelectTrigger>
                          <SelectContent>
                            {spreadsheets?.map((sheet: any) => (
                              <SelectItem key={sheet.id} value={sheet.id}>
                                {sheet.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    <div>
                      <Label className="text-slate-900 font-medium">Worksheet (Tab)</Label>
                      {isLoadingWorksheets ? (
                        <Skeleton className="h-10 w-full mt-2" />
                      ) : (
                        <Select value={selectedWorksheetId} onValueChange={setSelectedWorksheetId} disabled={!selectedSpreadsheetId}>
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select a worksheet" />
                          </SelectTrigger>
                          <SelectContent>
                            {worksheets?.map((sheet: any) => (
                              <SelectItem key={sheet.properties.title} value={sheet.properties.title}>
                                {sheet.properties.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Field Mapping Step */}
              {currentStep === "field-mapping" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{currentStepData?.title}</h2>
                    <p className="text-slate-600">{currentStepData?.description}</p>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <p className="text-sm text-blue-800">
                      Map your Meta Lead Form fields to Google Sheet columns. These columns will be created if they don't exist.
                    </p>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {isLoadingFields ? (
                      Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)
                    ) : (
                      mappings.map((mapping, idx) => (
                        <div key={idx} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-white shadow-sm">
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-slate-900">{mapping.metaFieldLabel}</p>
                            <p className="text-xs text-slate-500 font-mono">{mapping.metaFieldName}</p>
                          </div>
                          <div className="text-slate-400">→</div>
                          <div className="flex-1">
                            <Input 
                              value={mapping.sheetColumnName}
                              onChange={(e) => {
                                const newMappings = [...mappings];
                                newMappings[idx].sheetColumnName = e.target.value;
                                setMappings(newMappings);
                              }}
                              className="h-9"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Complete Step */}
              {currentStep === "complete" && (
                <div className="text-center space-y-6">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100">
                    <CheckCircle2 className="w-8 h-8 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Automation Created!</h2>
                    <p className="text-slate-600">Your automation is now active and will start syncing leads immediately.</p>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between mt-8 pt-8 border-t border-slate-200">
                <Button
                  variant="outline"
                  onClick={handlePrev}
                  disabled={currentStepIndex === 0}
                  className="border-slate-300"
                >
                  Previous
                </Button>

                {currentStep === "complete" ? (
                  <Button
                    onClick={handleComplete}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Go to Dashboard
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    className="bg-blue-600 hover:bg-blue-700 min-w-[100px]"
                    disabled={createAutomation.isPending || saveMappings.isPending}
                  >
                    {(createAutomation.isPending || saveMappings.isPending) ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                    ) : (
                      currentStep === "field-mapping" ? "Create Automation" : "Next"
                    )}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
