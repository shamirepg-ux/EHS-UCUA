import React, { useMemo, useState } from 'react';
import { Building2, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { ObservationRecord, SubcontractorRecord } from '../types/safety';

interface SubcontractorsViewProps {
  subcontractors: SubcontractorRecord[];
  records: ObservationRecord[];
  onSaveSubcontractor: (sub: SubcontractorRecord) => Promise<void>;
  onDeleteSubcontractor: (id: string) => Promise<void>;
}

export const SubcontractorsView: React.FC<SubcontractorsViewProps> = ({
  subcontractors,
  records,
  onSaveSubcontractor,
  onDeleteSubcontractor,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubcontractorRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState('');
  const [tradeScope, setTradeScope] = useState('');
  const [picName, setPicName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const statsByCompany = useMemo(() => {
    const map = new Map<string, { open: number; closed: number; good: number }>();
    for (const r of records) {
      const key = r.subcontractorCompany.trim().toLowerCase();
      if (!key) continue;
      const prev = map.get(key) || { open: 0, closed: 0, good: 0 };
      map.set(key, {
        open: prev.open + (r.status === 'Open' ? 1 : 0),
        closed: prev.closed + (r.status === 'Closed' ? 1 : 0),
        good: prev.good + (r.classification === 'Good Practice' ? 1 : 0),
      });
    }
    return map;
  }, [records]);

  const filteredSubs = useMemo(() => {
    if (!searchQuery.trim()) return subcontractors;
    const q = searchQuery.toLowerCase();
    return subcontractors.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.tradeScope.toLowerCase().includes(q) ||
        s.picName.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [subcontractors, searchQuery]);

  const openCreateForm = () => {
    setEditingSub(null);
    setCompanyName('');
    setTradeScope('');
    setPicName('');
    setPhone('');
    setEmail('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (sub: SubcontractorRecord) => {
    setEditingSub(sub);
    setCompanyName(sub.companyName);
    setTradeScope(sub.tradeScope);
    setPicName(sub.picName);
    setPhone(sub.phone);
    setEmail(sub.email);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setFormError('Subcontractor company name is required.');
      return;
    }
    setIsSaving(true);
    setFormError('');
    try {
      const nowIso = new Date().toISOString();
      const payload: SubcontractorRecord = {
        id: editingSub?.id || `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        companyName: companyName.trim(),
        tradeScope: tradeScope.trim(),
        picName: picName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        createdAt: editingSub?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await onSaveSubcontractor(payload);
      setIsFormOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">Subcontractor Name Register</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {subcontractors.length} registered {subcontractors.length === 1 ? 'subcontractor' : 'subcontractors'} available when logging UCUA observations
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-600 rounded-xl sm:rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Register Subcontractor
        </button>
      </div>

      {/* Add / Edit Inline Panel */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">
              {editingSub ? `Edit ${editingSub.companyName}` : 'Add New Subcontractor'}
            </h2>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Close form"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subcontractor Company Name *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter registered company name"
                required
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trade / Scope of Work
              </label>
              <input
                type="text"
                value={tradeScope}
                onChange={(e) => setTradeScope(e.target.value)}
                placeholder="e.g. Civil & Structure, M&E, Scaffolding"
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Person-in-Charge (PIC)
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Site supervisor or safety PIC name"
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile or office phone"
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600 tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="subcontractor@company.com"
                className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] sm:min-h-0 px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : editingSub ? 'Update' : 'Save Subcontractor'}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3.5 sm:p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subcontractor name, trade, PIC..."
            className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-3 py-2 text-base sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
          />
        </div>
      </div>

      {/* Empty State */}
      {filteredSubs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-10 sm:p-12 text-center space-y-3">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            {subcontractors.length === 0 ? 'No subcontractors registered yet' : 'No matching subcontractors found'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Register your site subcontractors and their Person-in-Charge details so you can select them quickly when logging UCUA observations.
          </p>
          {subcontractors.length === 0 && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register First Subcontractor
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Friendly Touch Cards (< md) */}
          <div className="md:hidden space-y-3">
            {filteredSubs.map((sub) => {
              const stats = statsByCompany.get(sub.companyName.trim().toLowerCase()) || {
                open: 0,
                closed: 0,
                good: 0,
              };
              return (
                <div
                  key={sub.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900">{sub.companyName}</h3>
                      {sub.tradeScope && (
                        <p className="text-xs text-slate-500 mt-0.5">{sub.tradeScope}</p>
                      )}
                    </div>
                    <div className="text-xs tabular-nums whitespace-nowrap shrink-0">
                      <span className={stats.open > 0 ? 'font-bold text-red-700' : 'text-slate-400'}>
                        {stats.open} open
                      </span>
                      <span className="text-slate-300 mx-1">/</span>
                      <span className="text-emerald-700 font-semibold">{stats.closed} closed</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <div>
                      <span className="text-slate-500">PIC: </span>
                      <span className="font-medium">{sub.picName || '-'}</span>
                    </div>
                    {(sub.phone || sub.email) && (
                      <div className="text-slate-600">
                        {sub.phone}
                        {sub.phone && sub.email ? ' · ' : ''}
                        {sub.email}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                    {confirmDeleteId === sub.id ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteSubcontractor(sub.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3.5 text-xs font-semibold text-white bg-red-700 rounded-lg cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 text-xs font-medium text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sub.id)}
                          aria-label={`Delete ${sub.companyName}`}
                          className="min-h-[40px] px-3 flex items-center gap-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(sub)}
                          aria-label={`Edit ${sub.companyName}`}
                          className="min-h-[40px] px-3.5 flex items-center gap-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Directory Table (md+) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Company Name</th>
                    <th className="py-3 px-4">Trade / Scope</th>
                    <th className="py-3 px-4">Person-in-Charge (PIC)</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4 text-right">Open / Closed</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredSubs.map((sub) => {
                    const stats = statsByCompany.get(sub.companyName.trim().toLowerCase()) || {
                      open: 0,
                      closed: 0,
                      good: 0,
                    };
                    return (
                      <tr key={sub.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{sub.companyName}</td>
                        <td className="py-3.5 px-4 text-slate-600">{sub.tradeScope || '-'}</td>
                        <td className="py-3.5 px-4 text-slate-800">{sub.picName || '-'}</td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <div>{sub.phone || '-'}</div>
                          {sub.email && <div className="text-[11px] text-slate-400">{sub.email}</div>}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                          <span className={stats.open > 0 ? 'font-semibold text-red-700' : 'text-slate-400'}>
                            {stats.open} open
                          </span>
                          <span className="text-slate-300 mx-1.5">/</span>
                          <span className="text-emerald-700 font-medium">{stats.closed} closed</span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === sub.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteSubcontractor(sub.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-red-700 rounded hover:bg-red-800 cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] font-medium text-slate-600 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditForm(sub)}
                                aria-label={`Edit ${sub.companyName}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(sub.id)}
                                aria-label={`Delete ${sub.companyName}`}
                                className="p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
