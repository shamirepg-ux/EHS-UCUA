import React, { useMemo, useState } from 'react';
import { FileDown, FileText, Printer } from 'lucide-react';
import {
  EntryClassification,
  ObservationRecord,
  ObservationStatus,
  ProjectConfig,
  ReportPeriod,
} from '../types/safety';
import { getTodayLocalDate } from '../utils/dateFilters';
import { filterObservationsByDateRange, getPeriodDateRange } from '../utils/dateFilters';
import { exportReportToPdf, exportReportToWord } from '../utils/exporters';

interface ReportExportViewProps {
  records: ObservationRecord[];
  projectConfig: ProjectConfig;
}

export const ReportExportView: React.FC<ReportExportViewProps> = ({
  records,
  projectConfig,
}) => {
  const [period, setPeriod] = useState<ReportPeriod>('Daily');
  const [anchorDate, setAnchorDate] = useState(getTodayLocalDate());
  const [customStart, setCustomStart] = useState(getTodayLocalDate());
  const [customEnd, setCustomEnd] = useState(getTodayLocalDate());
  const [statusFilter, setStatusFilter] = useState<'All' | ObservationStatus>('All');
  const [classFilter, setClassFilter] = useState<'All' | EntryClassification>('All');
  const [subcontractorFilter, setSubcontractorFilter] = useState<string>('All');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [exportMessage, setExportMessage] = useState('');

  const subcontractors = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.subcontractorCompany) set.add(r.subcontractorCompany);
    });
    return Array.from(set).sort();
  }, [records]);

  const dateRange = useMemo(
    () => getPeriodDateRange(period, anchorDate, customStart, customEnd),
    [period, anchorDate, customStart, customEnd]
  );

  const reportRecords = useMemo(() => {
    let list = filterObservationsByDateRange(records, dateRange.startDate, dateRange.endDate);
    if (statusFilter !== 'All') list = list.filter((r) => r.status === statusFilter);
    if (classFilter !== 'All') list = list.filter((r) => r.classification === classFilter);
    if (subcontractorFilter !== 'All') {
      list = list.filter((r) => r.subcontractorCompany === subcontractorFilter);
    }
    return list;
  }, [records, dateRange, statusFilter, classFilter, subcontractorFilter]);

  const generatedTimestamp = useMemo(() => {
    const now = new Date();
    return `${now.toLocaleDateString('en-MY')} ${now.toLocaleTimeString('en-MY', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }, []);

  const stats = useMemo(() => {
    return {
      total: reportRecords.length,
      open: reportRecords.filter((r) => r.status === 'Open').length,
      closed: reportRecords.filter((r) => r.status === 'Closed').length,
      highRisk: reportRecords.filter((r) => r.isHighRisk).length,
      goodPractice: reportRecords.filter((r) => r.classification === 'Good Practice').length,
    };
  }, [reportRecords]);

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    setExportMessage('');
    try {
      await exportReportToPdf(reportRecords, projectConfig, {
        periodLabel: dateRange.label,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        generatedAt: generatedTimestamp,
      });
      setExportMessage('PDF report downloaded.');
    } catch {
      setExportMessage('Failed to generate PDF. Try using Print Report.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    setIsExportingWord(true);
    setExportMessage('');
    try {
      await exportReportToWord(reportRecords, projectConfig, {
        periodLabel: dateRange.label,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        generatedAt: generatedTimestamp,
      });
      setExportMessage('Word (.doc) report downloaded.');
    } catch {
      setExportMessage('Failed to generate Word document.');
    } finally {
      setIsExportingWord(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Control Panel (hidden during print) */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">Daily, Weekly &amp; Monthly Report Export</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Generates formatted PDF and Word reports with the {projectConfig.projectName} project header and embedded before-action photo proof.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-600 rounded-xl sm:rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 sm:order-3"
            >
              <FileDown className="w-4 h-4" />
              {isExportingPdf ? 'Generating PDF...' : 'Download PDF'}
            </button>
            <button
              type="button"
              onClick={handleDownloadWord}
              disabled={isExportingWord}
              className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 rounded-xl sm:rounded-lg hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 sm:order-2"
            >
              <FileText className="w-4 h-4" />
              {isExportingWord ? 'Preparing Word...' : 'Download Word (.doc)'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:order-1"
            >
              <Printer className="w-4 h-4" />
              Print Report
            </button>
          </div>
        </div>

        {/* Period & Filter Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-slate-100 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Report Cadence</label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl sm:rounded-lg">
              {(['Daily', 'Weekly', 'Monthly', 'Custom'] as ReportPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`min-h-[38px] sm:min-h-0 py-1.5 px-2 text-xs font-semibold rounded-lg sm:rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    period === p
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {period !== 'Custom' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {period === 'Daily' ? 'Report Date' : period === 'Weekly' ? 'Week Containing' : 'Month Containing'}
              </label>
              <input
                type="date"
                value={anchorDate}
                onChange={(e) => setAnchorDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">From</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">To</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Classification</label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value as 'All' | EntryClassification)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-amber-600"
            >
              <option value="All">All Classifications</option>
              <option value="Hazard">Hazard</option>
              <option value="Unsafe Act">Unsafe Act</option>
              <option value="Good Practice">Good Practice</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | ObservationStatus)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-amber-600"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open Only</option>
              <option value="Closed">Closed Only</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subcontractor</label>
            <select
              value={subcontractorFilter}
              onChange={(e) => setSubcontractorFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-amber-600"
            >
              <option value="All">All Subcontractors</option>
              {subcontractors.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        {exportMessage && (
          <p className="text-xs font-semibold text-emerald-700">{exportMessage}</p>
        )}
      </div>

      {/* Printable A4 Sheet Preview */}
      <div className="print-only-full bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-8 space-y-6">
        {/* Official Project Header */}
        <div className="border border-slate-300 border-t-4 border-t-amber-600 rounded-lg overflow-hidden">
          <div className="bg-slate-50 text-slate-900 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {projectConfig.projectLogoDataUrl && (
                <img
                  src={projectConfig.projectLogoDataUrl}
                  alt={projectConfig.projectName}
                  className="h-11 w-11 object-contain bg-white border border-slate-200 rounded p-1 shrink-0"
                />
              )}
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">{projectConfig.projectName}</h2>
                <p className="text-xs text-slate-600">
                  {projectConfig.siteLocation} · {projectConfig.companySystem}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-sm font-bold text-amber-700">U SEE U ACT</div>
              <div className="text-xs text-slate-600 tabular-nums">{dateRange.label}</div>
            </div>
          </div>

          <div className="bg-white px-5 py-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <span>
              <strong>Report:</strong> {projectConfig.reportTitle}
            </span>
            <span>
              <strong>Main Contractor:</strong> {projectConfig.mainContractor} ·{' '}
              <strong>Safety Supervisor:</strong> {projectConfig.safetyOfficer}
            </span>
            <span className="tabular-nums text-slate-500">Generated: {generatedTimestamp}</span>
          </div>
        </div>

        {/* Report Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/70">
          <div className="p-3 text-center">
            <span className="block text-[11px] font-medium text-slate-500">Total Entries</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">{stats.total}</span>
          </div>
          <div className="p-3 text-center">
            <span className="block text-[11px] font-medium text-slate-500">Open Actions</span>
            <span className="text-lg font-bold text-red-700 tabular-nums">{stats.open}</span>
          </div>
          <div className="p-3 text-center">
            <span className="block text-[11px] font-medium text-slate-500">Closed</span>
            <span className="text-lg font-bold text-emerald-700 tabular-nums">{stats.closed}</span>
          </div>
          <div className="p-3 text-center">
            <span className="block text-[11px] font-medium text-slate-500">High Risk</span>
            <span className="text-lg font-bold text-amber-700 tabular-nums">{stats.highRisk}</span>
          </div>
          <div className="p-3 text-center">
            <span className="block text-[11px] font-medium text-slate-500">Good Practice</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">{stats.goodPractice}</span>
          </div>
        </div>

        {/* Summary Register Table */}
        {reportRecords.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-300 rounded-lg">
            <p className="text-sm font-semibold text-slate-800">No observations in this period</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Period range: {dateRange.startDate} to {dateRange.endDate}. Try switching to Weekly or Monthly, or change the report date.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900">1. Summary Register</h3>

              {/* Mobile Compact Summary List (hidden on desktop and print) */}
              <div className="md:hidden print:hidden divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {reportRecords.map((r, idx) => (
                  <div key={r.id} className="p-3.5 bg-white space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        #{idx + 1} · {r.refNo}
                      </span>
                      <span
                        className={`font-bold ${
                          r.status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800">{r.subcontractorCompany}</div>
                    <div className="text-slate-600">
                      {r.date} · {r.classification}
                      {r.isHighRisk ? ' (High Risk)' : ''} · {r.category}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop & Print Official 8-Column Register Table */}
              <div className="hidden md:block print:block overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                      <th className="py-2 px-3">No.</th>
                      <th className="py-2 px-3">Ref No.</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Classification</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3">Subcontractor</th>
                      <th className="py-2 px-3">Location</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reportRecords.map((r, idx) => (
                      <tr key={r.id}>
                        <td className="py-2 px-3 tabular-nums">{idx + 1}</td>
                        <td className="py-2 px-3 font-mono font-semibold tabular-nums">{r.refNo}</td>
                        <td className="py-2 px-3 tabular-nums whitespace-nowrap">{r.date}</td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {r.classification}
                          {r.isHighRisk ? ' (High Risk)' : ''}
                        </td>
                        <td className="py-2 px-3">{r.category}</td>
                        <td className="py-2 px-3">{r.subcontractorCompany}</td>
                        <td className="py-2 px-3">{r.location || '-'}</td>
                        <td
                          className={`py-2 px-3 text-right font-semibold ${
                            r.status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {r.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Photographic Evidence & Action Cards */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                2. Detailed Observation &amp; Subcontractor Action Form
              </h3>
              {reportRecords.map((r, idx) => (
                <article
                  key={r.id}
                  className="print-break-inside-avoid border border-slate-300 rounded-lg overflow-hidden bg-white"
                >
                  <div className="bg-slate-100 text-slate-900 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-semibold min-w-0 break-words">
                      #{idx + 1} · <span className="font-mono">{r.refNo}</span> · {r.classification}
                      {r.isHighRisk ? ' [HIGH RISK]' : ''} · {r.category}
                    </div>
                    <div
                      className={`font-bold shrink-0 ${
                        r.status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      STATUS: {r.status.toUpperCase()}
                    </div>
                  </div>

                  <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700">
                    <div className="break-words">
                      <strong>Date/Time:</strong> <span className="tabular-nums">{r.date} {r.time}</span>
                    </div>
                    <div className="break-words">
                      <strong>Subcontractor:</strong> {r.subcontractorCompany}
                      {r.subcontractorPic ? ` (${r.subcontractorPic})` : ''}
                    </div>
                    <div className="break-words">
                      <strong>Location:</strong> {r.location || '-'}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Before Column */}
                    <div className="p-4 space-y-3 min-w-0">
                      <h4 className="text-xs font-bold text-slate-900">
                        Hazard / Observation Identification
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed break-words">{r.description}</p>
                      <div>
                        <span className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                          Before-Action Photo Proof:
                        </span>
                        {r.beforePhotos.length > 0 ? (
                          <div className="grid grid-cols-1 gap-2">
                            {r.beforePhotos.map((p) => (
                              <div key={p.id} className="border border-slate-200 rounded overflow-hidden">
                                <img
                                  src={p.dataUrl}
                                  alt={p.caption || 'Before photo'}
                                  referrerPolicy="no-referrer"
                                  className="w-full max-h-52 object-cover"
                                />
                                {p.caption && (
                                  <div className="px-2 py-1 text-[11px] text-slate-600 bg-slate-50 border-t border-slate-200 break-words">
                                    {p.caption}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">No photo attached.</p>
                        )}
                      </div>
                    </div>

                    {/* After Column (Empty Fillable Form for Subcontractor) */}
                    <div className="p-4 space-y-3.5 flex flex-col min-w-0">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <h4 className="text-xs font-bold text-slate-900">
                            Subcontractor Reply &amp; Corrective Action
                          </h4>
                          <div className="flex items-center gap-3 text-[11px] text-slate-700">
                            <span className="inline-flex items-center gap-1">
                              <span className="inline-block w-3 h-3 border border-slate-400 rounded-[2px]" />
                              Pending for Action
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="inline-block w-3 h-3 border border-slate-400 rounded-[2px]" />
                              Closed
                            </span>
                          </div>
                        </div>
                        <div className="min-h-[112px] border border-slate-300 rounded bg-white p-2.5 flex flex-col justify-end">
                          <div className="text-[11px] text-slate-500 pt-2 border-t border-dashed border-slate-200">
                            Action By / Date:
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-bold text-slate-900 mb-1.5">
                          Supervisor Comment:
                        </span>
                        <div className="min-h-[76px] border border-slate-300 rounded bg-white p-2.5" />
                      </div>

                      <div className="flex-1 flex flex-col">
                        <span className="block text-xs font-bold text-slate-900 mb-1.5">
                          After-Action Photo Proof:
                        </span>
                        <div className="min-h-[148px] flex-1 border border-dashed border-slate-300 rounded bg-slate-50/50 flex items-center justify-center p-4 text-[11px] text-slate-400">
                          (Attach / insert after-action photo here)
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
