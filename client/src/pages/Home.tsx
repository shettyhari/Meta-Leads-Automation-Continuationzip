import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, Zap, BarChart3, Lock } from "lucide-react";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (isAuthenticated && !loading) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Navigation */}
      <nav className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Meta Lead Automation</h1>
          <a href={getLoginUrl()}>
            <Button className="bg-blue-600 hover:bg-blue-700">Sign In</Button>
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-8 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-5xl font-bold text-slate-900 leading-tight mb-6">
              Automate Your Meta Leads
            </h2>
            <p className="text-xl text-slate-600 mb-8 leading-relaxed">
              Sync Facebook Lead Ads directly to Google Sheets in real-time. No manual work. No missed leads. Pure automation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href={getLoginUrl()}>
                <Button className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-lg px-8 py-6 gap-2">
                  Get Started <ArrowRight className="w-5 h-5" />
                </Button>
              </a>
              <Button variant="outline" className="w-full sm:w-auto border-slate-300 text-lg px-8 py-6">
                Learn More
              </Button>
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl blur-3xl opacity-20"></div>
              <div className="relative bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-8 border border-blue-200/50">
                <div className="space-y-4">
                  <div className="h-12 bg-blue-200 rounded-lg"></div>
                  <div className="h-8 bg-slate-200 rounded-lg w-2/3"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-slate-100 rounded"></div>
                    <div className="h-4 bg-slate-100 rounded w-5/6"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-8 py-24">
          <h3 className="text-3xl font-bold text-slate-900 text-center mb-16">Why Choose Meta Lead Automation?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
              <h4 className="text-lg font-semibold text-slate-900 mb-2">Real-Time Sync</h4>
              <p className="text-slate-600">Leads appear in your Google Sheet within seconds of submission. No delays, no manual uploads.</p>
            </div>
            <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
              <h4 className="text-lg font-semibold text-slate-900 mb-2">Complete Visibility</h4>
              <p className="text-slate-600">Track all your leads in one place with status, temperature, and custom fields. Full control and insights.</p>
            </div>
            <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                <Lock className="w-6 h-6 text-purple-600" />
              </div>
              <h4 className="text-lg font-semibold text-slate-900 mb-2">Secure & Reliable</h4>
              <p className="text-slate-600">Enterprise-grade security with OAuth authentication. Your data is always protected and backed up.</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 py-16">
        <div className="max-w-4xl mx-auto px-8 text-center">
          <h3 className="text-3xl font-bold text-white mb-4">Ready to automate your lead management?</h3>
          <p className="text-blue-100 mb-8 text-lg">Start syncing your Meta leads to Google Sheets today. It takes less than 5 minutes to set up.</p>
          <a href={getLoginUrl()}>
            <Button className="bg-white text-blue-600 hover:bg-blue-50 text-lg px-8 py-6 gap-2">
              Get Started Now <ArrowRight className="w-5 h-5" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
