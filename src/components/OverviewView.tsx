import React from 'react';
import { ArrowRight, FileDown, Plus } from 'lucide-react';
import { ObservationRecord, ProjectConfig } from '../types/safety';

interface OverviewViewProps {
  records: ObservationRecord[];
  projectConfig: ProjectConfig;
  onNewObservation: () => void;
  onOpenRecord: (record: ObservationRecord) => void;
  onNavigate: (view: 'log' | 'subcontractors' | 'reports' | 'settings') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  records,
  projectConfig,
  onNewObservation,
  onOpenRecord,
  onNavigate,
}) => {
  const totalCount = records.length;
  const openRecords = records.filter((r) => r.status === 'Open');
  const closedRecords = records.filter((r) => r.status === 'Closed');
  const highRiskOpenCount = openRecords.filter((r) => r.isHighRisk).length;
  const goodPracticeCount = records.filter((r) => r.classification === 'Good Practice').length;
  const closureRate = totalCount > 0 ? Math.round((closedRecords.length / totalCount) * 100) : 0;

  // Group by category
  const categoryMap = new Map<string, { total: number; open: number; highRisk: number }>();
  for (const r of records) {
    const prev = categoryMap.get(r.category) || { total: 0, open: 0, highRisk: 0 };
    categoryMap.set(r.category, {
      total: prev.total + 1,
      open: prev.open + (r.status === 'Open' ? 1 : 0),
      highRisk: prev.highRisk + (r.isHighRisk ? 1 : 0),
    });
  }
  const topCategories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 6);

  // Group by subcontractor
  const subMap = new Map<string, { total: number; open: number; closed: number; good: number }>();
  for (const r of records) {
    const name = r.subcontractorCompany || 'Unspecified';
    const prev = subMap.get(name) || { total: 0, open: 0, closed: 0, good: 0 };
    subMap.set(name, {
      total: prev.total + 1,
      open: prev.open + (r.status === 'Open' ? 1 : 0),
      closed: prev.closed + (r.status === 'Closed' ? 1 : 0),
      good: prev.good + (r.classification === 'Good Practice' ? 1 : 0),
    });
  }
  const subcontractorStats = Array.from(subMap.entries()).sort(
    (a, b) => b[1].open - a[1].open || b[1].total - a[1].total
  );

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Project Context Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
          <img
            src={projectConfig.projectLogoDataUrl || '/assets/aistudio/188884-300825114813__1__62c99083.jpg'}
            alt={`${projectConfig.companySystem} logo`}
            className="h-9 sm:h-11 w-auto max-w-[180px] object-contain self-start sm:self-center shrink-0"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{projectConfig.projectName}</span>
              <span aria-hidden="true">·</span>
              <span>{projectConfig.siteLocation}</span>
              <span aria-hidden="true">·</span>
              <span>{projectConfig.companySystem}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Site Safety &amp; Health Register
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Log hazards, unsafe acts, and good practices on site, track subcontractor rectification, and export Daily, Weekly, or Monthly reports.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-slate-600" />
            <span>Export PDF/Word</span>
          </button>
          <button
            type="button"
            onClick={onNewObservation}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 px-3.5 sm:px-4 py-2.5 text-xs font-semibold text-white bg-amber-600 rounded-xl sm:rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Log Observation</span>
          </button>
        </div>
      </div>

      {/* 2-Column Mobile / 4-Column Desktop KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5">
          <span className="block text-xs font-medium text-slate-500">Total Logs</span>
          <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">{totalCount}</span>
            <span className="text-[11px] sm:text-xs text-slate-500 tabular-nums">{closureRate}% closed</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5">
          <span className="block text-xs font-medium text-slate-500">Open Actions</span>
          <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-2xl sm:text-3xl font-bold text-red-700 tabular-nums">{openRecords.length}</span>
            <span className="text-[11px] sm:text-xs font-medium text-red-700 tabular-nums">
              {highRiskOpenCount} High Risk
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5">
          <span className="block text-xs font-medium text-slate-500">Verified &amp; Closed</span>
          <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">{closedRecords.length}</span>
            <span className="text-[11px] sm:text-xs text-slate-500">Signed off</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5">
          <span className="block text-xs font-medium text-slate-500">Good Practice</span>
          <div className="mt-1.5 sm:mt-2 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">{goodPracticeCount}</span>
            <span className="text-[11px] sm:text-xs text-emerald-700 font-medium">Commended</span>
          </div>
        </div>
      </div>

      {/* Open Action Queue + Subcontractor Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6">
        {/* Pending Open Actions */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Pending Subcontractor Actions
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                Open hazards and unsafe acts awaiting subcontractor rectification and photo verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {openRecords.length === 0 ? (
            <div className="p-6 sm:p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                {totalCount === 0 ? 'Ready for your first site inspection' : 'No open hazards pending action'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {totalCount === 0
                  ? 'Register your site subcontractors first or log a new UCUA observation to start tracking safety issues.'
                  : 'All logged hazards and unsafe acts have been rectified and closed.'}
              </p>
              {totalCount === 0 && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('subcontractors')}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Register Subcontractors
                  </button>
                  <button
                    type="button"
                    onClick={onNewObservation}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    Log First Observation
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {openRecords.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenRecord(item)}
                  className="w-full text-left px-4 sm:px-5 py-3.5 sm:py-4 hover:bg-slate-50 active:bg-slate-100/70 transition-colors flex items-start sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                    {item.beforePhotos[0] ? (
                      <img
                        src={item.beforePhotos[0].dataUrl}
                        alt={item.category}
                        referrerPolicy="no-referrer"
                        className="w-14 h-12 sm:w-16 sm:h-12 object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-14 h-12 sm:w-16 sm:h-12 rounded-lg border border-slate-200 bg-slate-100 shrink-0 flex items-center justify-center text-[10px] text-slate-400">
                        No photo
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">{item.refNo}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.date}</span>
                        <span aria-hidden="true">·</span>
                        <span className={item.isHighRisk ? 'font-semibold text-red-700' : 'text-amber-700 font-medium'}>
                          {item.classification}{item.isHighRisk ? ' (High Risk)' : ''}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.subcontractorCompany}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {item.category} — {item.description}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span className="text-xs font-semibold text-red-700">Open</span>
                    <span className="hidden sm:inline-block text-xs font-semibold text-slate-700 border border-slate-300 rounded-md px-2.5 py-1 bg-white">
                      Reply / Close
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Subcontractor & Category Breakdown */}
        <div className="space-y-5 sm:space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">Subcontractor Action Tracker</h2>
              <button
                type="button"
                onClick={() => onNavigate('subcontractors')}
                className="min-h-[40px] flex items-center text-xs font-semibold text-amber-700 hover:text-amber-800 whitespace-nowrap cursor-pointer"
              >
                Manage List →
              </button>
            </div>
            {subcontractorStats.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">No subcontractor observations recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="text-left font-semibold px-4 py-2.5">Subcontractor</th>
                      <th className="text-right font-semibold px-3 py-2.5">Open</th>
                      <th className="text-right font-semibold px-3 py-2.5">Closed</th>
                      <th className="text-right font-semibold px-4 py-2.5">Good</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {subcontractorStats.map(([company, stats]) => (
                      <tr key={company} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-800 max-w-[160px] truncate" title={company}>
                          {company}
                        </td>
                        <td className={`px-3 py-2.5 text-right tabular-nums font-semibold ${stats.open > 0 ? 'text-red-700' : 'text-slate-400'}`}>
                          {stats.open}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">
                          {stats.closed}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                          {stats.good}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">Top Observation Categories</h2>
            </div>
            {topCategories.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">No categories logged yet.</div>
            ) : (
              <div className="p-4 space-y-3">
                {topCategories.map(([cat, stats]) => {
                  const pct = totalCount > 0 ? Math.round((stats.total / totalCount) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 truncate pr-2">{cat}</span>
                        <span className="text-slate-500 tabular-nums shrink-0">
                          {stats.total} ({stats.open} open)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${stats.open > 0 ? 'bg-amber-600' : 'bg-emerald-600'}`}
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
