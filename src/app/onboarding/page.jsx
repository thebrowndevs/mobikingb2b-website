'use client';

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { getOnboardingStatusApi } from "@/lib/services/operations/OnboardingApi";
import { Loader2 } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const { accessToken, onboardingStep, refreshOnboardingStatus } = useAuth();

  useEffect(() => {
    const handleRedirect = async () => {
      let currentStep = onboardingStep;
      let hasBusinessAddress = true;

      if (accessToken) {
        try {
          const status = await getOnboardingStatusApi(accessToken);
          currentStep = status?.step ?? currentStep;
          hasBusinessAddress = status?.hasBusinessAddress ?? true;
        } catch (err) {
          console.error("Failed to fetch onboarding status:", err);
        }
      } else if (currentStep === null) {
        currentStep = await refreshOnboardingStatus();
      }

      if (currentStep === 0) {
        router.replace("/onboarding/business");
      } else if (currentStep === 1) {
        router.replace(hasBusinessAddress ? "/onboarding/warehouse" : "/onboarding/business");
      } else {
        router.replace("/");
      }
    };

    handleRedirect();
  }, [accessToken, onboardingStep, refreshOnboardingStatus, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center space-y-3">
        <Loader2 className="animate-spin text-primary mx-auto" size={32} />
        <p className="text-sm font-semibold text-slate-500">Loading your setup...</p>
      </div>
    </div>
  );
}
