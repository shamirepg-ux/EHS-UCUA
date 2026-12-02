import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, SlidersHorizontal } from 'lucide-react';
import {
  EntryClassification,
  HAZARD_CATEGORIES,
  ObservationRecord,
  ObservationStatus,
} from '../types/safety';
import { filterObservationsByDateRange, getPeriodDateRange, getTodayLocalDate } from '../utils/dateFilters';

interface ObservationLogViewProps {
  records: ObservationRecord[];
  onNewObservation: () => void;
  onSelectRecord: (record: ObservationRecord) => void;
}

type DateQuickFilter = 'All' | 'Daily' | 'Weekly' | 'Monthly';

export const ObservationLogView: React.FC<ObservationLogViewProps> = ({
  records,
  onNewObservation,
  onSelectRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<'All' | EntryClassification>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ObservationStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<DateQuickFilter>('All');
  const [anchorDate, setAnchorDate] = useState(getTodayLocalDate());
  const [onlyHighRisk, setOnlyHighRisk] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const filteredRecords = useMemo(() => {
    let list = records;

    if (dateFilter !== 'All') {
      const range = getPeriodDateRange(dateFilter, anchorDate);
      list = filterObservationsByDateRange(list, range.startDate, range.endDate);
    }

    if (classificationFilter !== 'All') {
      list = list.filter((r) => r.classification === classificationFilter);
    }

    if (statusFilter !== 'All') {
      list = list.filter((r) => r.status === statusFilter);
    }

    if (categoryFilter !== 'All') {
      list = list.filter((r) => r.category === categoryFilter);
    }

    if (onlyHighRisk) {
      list = list.filter((r) => r.isHighRisk);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.refNo.toLowerCase().includes(q) ||
          r.subcontractorCompany.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.reply.actionTaken.toLowerCase().includes(q)
      );
    }

    return list;
  }, [
    records,
    dateFilter,
    anchorDate,
    classificationFilter,
    statusFilter,
    categoryFilter,
    onlyHighRisk,
    searchQuery,
  ]);

  const activeExtraFilterCount =
    (dateFilter !== 'All' ? 1 : 0) +
    (categoryFilter !== 'All' ? 1 : 0) +
    (onlyHighRisk ? 1 : 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">UCUA Observation Register</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Showing {filteredRecords.length} of {records.length} observations
          </p>
        </div>
        <button
          type="button"
          onClick={onNewObservation}
          className="hidden sm:inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Log Observation
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-center">
          {/* Search Input + Mobile Extra Filter Toggle */}
          <div className="lg:col-span-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tracking no, subcontractor, hazard..."
                className="w-full min-h-[44px] sm:min-h-[38px] pl-9 pr-3 py-2 text-base sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowMoreFilters((prev) => !prev)}
              className="lg:hidden min-h-[44px] px-3 flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filter{activeExtraFilterCount > 0 ? ` (${activeExtraFilterCount})` : ''}</span>
            </button>
          </div>

          {/* Classification Tabs */}
          <div className="lg:col-span-5 grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl sm:rounded-lg">
            {(['All', 'Hazard', 'Unsafe Act', 'Good Practice'] as const).map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassificationFilter(cls)}
                className={`min-h-[38px] sm:min-h-0 px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer truncate ${
                  classificationFilter === cls
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls === 'Good Practice' ? 'Good' : cls}
              </button>
            ))}
          </div>

          {/* Status Tabs */}
          <div className="lg:col-span-3 grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl sm:rounded-lg">
            {(['All', 'Open', 'Closed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Second Filter Row: Always visible on lg:, collapsible on mobile */}
        <div
          className={`${
            showMoreFilters ? 'flex' : 'hidden lg:flex'
          } flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3 pt-2.5 border-t border-slate-100`}
        >
          <div className="grid grid-cols-4 sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl sm:rounded-lg">
            {(['All', 'Daily', 'Weekly', 'Monthly'] as DateQuickFilter[]).map((df) => (
              <button
                key={df}
                type="button"
                onClick={() => setDateFilter(df)}
                className={`min-h-[38px] sm:min-h-0 px-2.5 py-1 text-xs font-semibold rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dateFilter === df
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {df === 'All' ? 'All Dates' : df}
              </button>
            ))}
          </div>

          {dateFilter !== 'All' && (
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="min-h-[42px] sm:min-h-0 px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg tabular-nums focus:outline-none focus:border-amber-600"
            />
          )}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[42px] sm:min-h-0 px-3 py-1.5 text-sm sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg bg-white text-slate-700 focus:outline-none focus:border-amber-600"
          >
            <option value="All">All Hazard Categories</option>
            {HAZARD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer sm:ml-auto select-none">
            <input
              type="checkbox"
              checked={onlyHighRisk}
              onChange={(e) => setOnlyHighRisk(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            High Risk Activity only
          </label>
        </div>
      </div>

      {/* Empty State */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-10 sm:p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">No matching safety observations found</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Adjust your search filters or log a new UCUA observation to start tracking subcontractor actions.
          </p>
          <button
            type="button"
            onClick={onNewObservation}
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log Observation
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Friendly Touch Card Feed (< md) */}
          <div className="md:hidden space-y-3">
            {filteredRecords.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRecord(item)}
                className="w-full text-left bg-white border border-slate-200 rounded-2xl p-4 space-y-3 active:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums min-w-0">
                    <span className="font-bold text-slate-900 truncate">{item.refNo}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.date}</span>
                  </div>
                  <span
                    className={`text-xs font-bold shrink-0 ${
                      item.status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {item.beforePhotos[0] ? (
                    <img
                      src={item.beforePhotos[0].dataUrl}
                      alt={item.category}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 object-cover rounded-xl border border-slate-200 shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="w-20 h-16 rounded-xl border border-dashed border-slate-200 bg-slate-50 shrink-0 flex items-center justify-center text-[11px] text-slate-400">
                      No photo
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                      <span
                        className={
                          item.classification === 'Good Practice'
                            ? 'text-emerald-700'
                            : item.classification === 'Hazard'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }
                      >
                        {item.classification}
                      </span>
                      {item.isHighRisk && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">·</span>
                          <span className="text-red-700">High Risk</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {item.subcontractorCompany}
                    </p>
                    <p className="text-xs font-medium text-slate-700 truncate">{item.category}</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate pr-2">
                    {item.location || 'Site-wide'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 shrink-0">
                    Open &amp; Reply
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop High-Density Table (md+) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Tracking / Date</th>
                    <th className="py-3 px-4 whitespace-nowrap">Type &amp; Category</th>
                    <th className="py-3 px-4 whitespace-nowrap">Subcontractor &amp; Location</th>
                    <th className="py-3 px-4">Observation &amp; Action Taken</th>
                    <th className="py-3 px-4 whitespace-nowrap">Photos (Before / After)</th>
                    <th className="py-3 px-4 whitespace-nowrap text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredRecords.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onSelectRecord(item)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer align-top"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">{item.refNo}</div>
                        <div className="text-slate-500 tabular-nums mt-0.5">
                          {item.date} · {item.time}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <span
                            className={
                              item.classification === 'Good Practice'
                                ? 'text-emerald-700'
                                : item.classification === 'Hazard'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }
                          >
                            {item.classification}
                          </span>
                          {item.isHighRisk && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-red-700">High Risk</span>
                            </>
                          )}
                        </div>
                        <div className="text-slate-700 font-medium mt-0.5">{item.category}</div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <div className="font-semibold text-slate-900">{item.subcontractorCompany}</div>
                        <div className="text-slate-500 mt-0.5">{item.location || 'Site-wide'}</div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[240px] max-w-sm">
                        <p className="text-slate-800 line-clamp-2">{item.description}</p>
                        {item.reply.actionTaken && (
                          <p className="text-emerald-800 mt-1 line-clamp-1">
                            Action: {item.reply.actionTaken}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {item.beforePhotos[0] ? (
                            <img
                              src={item.beforePhotos[0].dataUrl}
                              alt="Before"
                              referrerPolicy="no-referrer"
                              className="w-12 h-9 object-cover rounded border border-slate-200 bg-slate-100"
                            />
                          ) : (
                            <span className="w-12 h-9 rounded border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                              None
                            </span>
                          )}
                          <span className="text-slate-300">/</span>
                          {item.reply.afterPhotos[0] ? (
                            <img
                              src={item.reply.afterPhotos[0].dataUrl}
                              alt="After"
                              referrerPolicy="no-referrer"
                              className="w-12 h-9 object-cover rounded border border-emerald-200 bg-slate-100"
                            />
                          ) : (
                            <span className="w-12 h-9 rounded border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                              Pending
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div
                          className={`font-semibold ${
                            item.status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {item.status}
                        </div>
                        <div className="text-[11px] text-amber-700 font-medium mt-1">
                          Open details →
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
