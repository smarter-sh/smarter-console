/**
 * App Builder's tour: the introduction, and then, on an app's page, a walk around its windows. It opens by itself the first
 * time that the user opens App Builder, once the welcome dialog is out of the way, and again with the Tour button.
 */
import { OnboardingHints, OnboardingOutcomes, Tour, waitUntil, type Onboarding } from "@smarter/onboarding";
import { useEffect } from "react";

import { TourDialog } from "./TourDialog";
import { windowSteps } from "./windows";

/** The part of the tour that shows, or null for none. */
export type TourStage = "introduction" | "windows" | null;

/** The console's welcome dialog, which the tour waits for the user to close. See @smarter/welcome. */
const WELCOME_DIALOG = ".smarter-welcome-backdrop";

export interface AppBuilderTourProps {
  onboarding: Onboarding;
  stage: TourStage;
  onStage: (stage: TourStage) => void;
  /** Whether the page has an app's windows to show around. */
  hasWindows?: boolean;
}

export function AppBuilderTour({ onboarding, stage, onStage, hasWindows = false }: AppBuilderTourProps) {
  const { shouldShow, record } = onboarding;
  const opensByItself = shouldShow(OnboardingHints.APP_BUILDER_TOUR);
  useEffect(() => {
    if (!opensByItself) return;
    const controller = new AbortController();
    void waitUntil(() => !document.querySelector(WELCOME_DIALOG), { signal: controller.signal }).then((isClosed) => {
      if (isClosed && !controller.signal.aborted) onStage("introduction");
    });
    return () => controller.abort();
  }, [opensByItself, onStage]);

  if (stage === "windows") return <Tour steps={windowSteps()} onFinish={() => onStage(null)} />;
  if (stage !== "introduction") return null;
  const finish = (completed: boolean, next: TourStage) => {
    record(OnboardingHints.APP_BUILDER_TOUR, completed ? OnboardingOutcomes.COMPLETED : OnboardingOutcomes.DISMISSED);
    onStage(next);
  };
  return (
    <TourDialog
      onClose={(completed) => finish(completed, null)}
      onShowWindows={hasWindows ? () => finish(true, "windows") : undefined}
    />
  );
}
