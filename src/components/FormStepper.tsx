"use client";
import { tr } from "@/lib/i18n-core";
import React from "react";
import { Check } from "lucide-react";

export interface StepItem {
  id: number;
  label: string;
  description?: string;
}

interface FormStepperProps {
  steps: StepItem[];
  currentStep: number;
  onStepClick?: (step: number) => void;
  className?: string;
}

export default function FormStepper({
  steps,
  currentStep,
  onStepClick,
  className = "",
}: FormStepperProps) {
  return (
    <div className={`w-full py-2 ${className}`}>
      {/* Barre de progression avec numéros */}
      <nav aria-label={tr("form.progress")} className="flex items-center justify-between">
        {steps.map((step, idx) => {
          const isDone = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          const isClickable = onStepClick && isDone;

          return (
            <React.Fragment key={step.id}>
              {/* Étape */}
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && onStepClick(step.id)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-all ${
                    isDone
                      ? "bg-emerald-600 text-white cursor-pointer hover:bg-emerald-700"
                      : isCurrent
                      ? "bg-ink text-white ring-4 ring-accent/20"
                      : "bg-paper text-soft ring-1 ring-line cursor-default"
                  }`}
                >
                  {isDone ? <Check size={14} className="stroke-[3]" /> : step.id}
                </button>
                <span
                  className={`mt-1 text-[11px] sm:text-xs text-center font-medium max-w-[65px] sm:max-w-[110px] md:max-w-none truncate transition-colors ${
                    isCurrent
                      ? "text-ink font-semibold"
                      : isDone
                      ? "text-emerald-700"
                      : "text-soft"
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {/* Ligne connectrice entre étapes */}
              {idx < steps.length - 1 && (
                <div
                  aria-hidden
                  className={`h-0.5 flex-1 mx-2 sm:mx-3 -mt-4 transition-colors ${
                    currentStep > idx + 1 ? "bg-emerald-500" : "bg-line"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
}
