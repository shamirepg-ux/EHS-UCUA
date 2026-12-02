import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ProjectConfig } from '../types/safety';

interface HowToUseViewProps {
  projectConfig: ProjectConfig;
  onNavigate: (view: 'overview' | 'log' | 'subcontractors' | 'reports' | 'settings') => void;
  onNewObservation: () => void;
}

const WORKFLOW_STEPS = [
  {
    number: '01.',
    title: 'Confirm Project Header Details',
    description:
      'Open Project Header in the sidebar to verify your site header (default: DayOne BTP · Banting Technology Park · EPG Engineering System), main contractor, and safety supervisor name. This header prints automatically at the top of every exported PDF and Word report.',
    actionLabel: 'Open Project Header',
    targetView: 'settings' as const,
  },
  {
    number: '02.',
    title: 'Register Site Subcontractors',
    description:
      'Go to Subcontractors in the sidebar and register each subcontractor company name, trade scope, Person-in-Charge (PIC), and contact details. Once registered, you can select subcontractors from a dropdown whenever logging a new safety observation.',
    actionLabel: 'Open Subcontractor Register',
    targetView: 'subcontractors' as const,
  },
  {
    number: '03.',
    title: 'Log Hazard, Unsafe Act, or Good Practice (U SEE)',
    description:
      'Click Log Observation at the top right. Choose Hazard, Unsafe Act, or Good Practice, enter your manual Tracking No. (for example: UCUA-2026-001), select the hazard category (such as High Risk Activity, Barricade & Edge Protection, Floor Openings, Cable Management, or Protruding Objects), describe the finding, and attach before-action photo proof.',
    actionLabel: 'Log an Observation',
    targetView: 'new' as const,
  },
  {
    number: '04.',
    title: 'Export PDF or Word Action Sheet for Subcontractor',
    description:
      'Open Reports & Export and filter by Daily, Weekly, Monthly, or Custom dates. Click Download PDF, Download Word (.doc), or Print Report. Each exported form prints the project header, observation details, and before-action photo while leaving the Subcontractor Reply & Corrective Action, Supervisor Comment, and After-Action Photo Proof sections empty for the subcontractor to complete.',
    actionLabel: 'Open Reports & Export',
    targetView: 'reports' as const,
  },
  {
    number: '05.',
    title: 'Record Subcontractor Reply & Close the Case (U ACT)',
    description:
      'When the subcontractor completes corrective works and submits proof, open the entry from Overview or Observation Log. Enter the corrective action taken, upload after-action photo proof, add your safety supervisor verification comment, and click Verify & Close Case to update the status from Open to Closed.',
    actionLabel: 'Open Observation Log',
    targetView: 'log' as const,
  },
];

export const HowToUseView: React.FC<HowToUseViewProps> = ({
  projectConfig,
  onNavigate,
  onNewObservation,
}) => {
  return (
    <div className="max-w-4xl space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-6 space-y-2">
        <div className="text-xs text-slate-500 font-medium">
          {projectConfig.projectName} · {projectConfig.siteLocation} · {projectConfig.companySystem}
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          How to Use the U SEE U ACT (UCUA) System
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
          Follow this step-by-step workflow to record site safety hazards, unsafe acts, and positive practices, issue action sheets to subcontractors, verify closure, and generate Daily, Weekly, or Monthly reports.
        </p>
      </div>

      {/* Step-by-Step Guide */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl divide-y divide-slate-200">
        {WORKFLOW_STEPS.map((step) => (
          <div
            key={step.number}
            className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4"
          >
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                <span className="font-mono text-amber-700 mr-2">{step.number}</span>
                {step.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.description}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (step.targetView === 'new') {
                  onNewObservation();
                } else {
                  onNavigate(step.targetView);
                }
              }}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 w-full sm:w-auto sm:self-start cursor-pointer"
            >
              {step.actionLabel}
              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        ))}
      </div>

      {/* Data Storage & Tips */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Tips for Site Safety Supervisors</h2>
        <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-5">
          <li>
            <strong>Manual Tracking Numbers:</strong> Assign consistent tracking numbers when logging observations (for example, <span className="font-mono text-slate-800">UCUA-2026-001</span>) to match your physical site logbook or PTW register.
          </li>
          <li>
            <strong>Offline Storage &amp; Backups:</strong> All observations, subcontractor records, and compressed site photos are stored locally in your browser so you can work directly on site. Use <strong>Backup Records (JSON)</strong> under Project Header regularly to save a backup file or transfer records to another computer.
          </li>
          <li>
            <strong>High Risk Activities:</strong> Categories such as Barricade &amp; Edge Protection, Floor Openings &amp; Penetrations, Working at Height, Lifting &amp; Hoisting, Scaffolding &amp; Access, Excavation &amp; Trenching, and Hot Work automatically flag as High Risk Activity, and you can toggle the High Risk checkbox manually anytime.
          </li>
        </ul>
      </div>
    </div>
  );
};
