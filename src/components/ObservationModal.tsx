import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EntryClassification,
  HAZARD_CATEGORIES,
  HIGH_RISK_DEFAULT_CATEGORIES,
  HazardCategory,
  ObservationRecord,
  ObservationStatus,
  ProjectConfig,
  SubcontractorRecord,
} from '../types/safety';
import { getTodayLocalDate } from '../utils/dateFilters';
import { PhotoUploader } from './PhotoUploader';

interface ObservationModalProps {
  isOpen: boolean;
  initialRecord?: ObservationRecord | null;
  existingRecords: ObservationRecord[];
  subcontractors: SubcontractorRecord[];
  projectConfig: ProjectConfig;
  initialTab?: 'observation' | 'reply';
  onClose: () => void;
  onSave: (record: ObservationRecord) => Promise<void>;
  onQuickAddSubcontractor: (sub: SubcontractorRecord) => Promise<void>;
}

export const ObservationModal: React.FC<ObservationModalProps> = ({
  isOpen,
  initialRecord,
  existingRecords,
  subcontractors,
  projectConfig,
  initialTab = 'observation',
  onClose,
  onSave,
  onQuickAddSubcontractor,
}) => {
  const [activeTab, setActiveTab] = useState<'observation' | 'reply'>(initialTab);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [refNo, setRefNo] = useState('');
  const [date, setDate] = useState(getTodayLocalDate());
  const [time, setTime] = useState('09:00');
  const [classification, setClassification] = useState<EntryClassification>('Hazard');
  const [category, setCategory] = useState<HazardCategory>('Barricade & Edge Protection');
  const [isHighRisk, setIsHighRisk] = useState(true);
  const [location, setLocation] = useState('');
  const [mainContractor, setMainContractor] = useState(projectConfig.mainContractor);
  const [subcontractorCompany, setSubcontractorCompany] = useState('');
  const [subcontractorPic, setSubcontractorPic] = useState('');
  const [description, setDescription] = useState('');
  const [beforePhotos, setBeforePhotos] = useState<ObservationRecord['beforePhotos']>([]);

  const [status, setStatus] = useState<ObservationStatus>('Open');
  const [actionTaken, setActionTaken] = useState('');
  const [replyDate, setReplyDate] = useState('');
  const [repliedBy, setRepliedBy] = useState('');
  const [afterPhotos, setAfterPhotos] = useState<ObservationRecord['reply']['afterPhotos']>([]);
  const [supervisorComment, setSupervisorComment] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [closedDate, setClosedDate] = useState('');
  const [saveNewSubcontractor, setSaveNewSubcontractor] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setFormError('');

    if (initialRecord) {
      setRefNo(initialRecord.refNo);
      setDate(initialRecord.date);
      setTime(initialRecord.time);
      setClassification(initialRecord.classification);
      setCategory(initialRecord.category);
      setIsHighRisk(initialRecord.isHighRisk);
      setLocation(initialRecord.location);
      setMainContractor(initialRecord.mainContractor || projectConfig.mainContractor);
      setSubcontractorCompany(initialRecord.subcontractorCompany);
      setSubcontractorPic(initialRecord.subcontractorPic);
      setDescription(initialRecord.description);
      setBeforePhotos(initialRecord.beforePhotos);
      setStatus(initialRecord.status);
      setActionTaken(initialRecord.reply.actionTaken);
      setReplyDate(initialRecord.reply.replyDate);
      setRepliedBy(initialRecord.reply.repliedBy);
      setAfterPhotos(initialRecord.reply.afterPhotos);
      setSupervisorComment(initialRecord.reply.supervisorComment);
      setVerifiedBy(initialRecord.reply.verifiedBy);
      setClosedDate(initialRecord.reply.closedDate);
    } else {
      const today = getTodayLocalDate();
      const nowTime = new Date().toTimeString().slice(0, 5);
      setRefNo('');
      setDate(today);
      setTime(nowTime);
      setClassification('Hazard');
      setCategory('Barricade & Edge Protection');
      setIsHighRisk(true);
      setLocation('');
      setMainContractor(projectConfig.mainContractor);
      setSubcontractorCompany('');
      setSubcontractorPic('');
      setDescription('');
      setBeforePhotos([]);
      setStatus('Open');
      setActionTaken('');
      setReplyDate('');
      setRepliedBy('');
      setAfterPhotos([]);
      setSupervisorComment('');
      setVerifiedBy('');
      setClosedDate('');
    }
  }, [isOpen, initialRecord, initialTab, projectConfig]);

  if (!isOpen) return null;

  const handleClassificationChange = (nextClass: EntryClassification) => {
    setClassification(nextClass);
    if (nextClass === 'Good Practice') {
      setIsHighRisk(false);
      setCategory('Positive Safety & Good Practice');
      setStatus('Closed');
      if (!closedDate) setClosedDate(date);
    } else if (category === 'Positive Safety & Good Practice') {
      setCategory('Barricade & Edge Protection');
      setIsHighRisk(true);
      if (!initialRecord) setStatus('Open');
    }
  };

  const handleCategoryChange = (nextCat: HazardCategory) => {
    setCategory(nextCat);
    if (classification !== 'Good Practice') {
      setIsHighRisk(HIGH_RISK_DEFAULT_CATEGORIES.has(nextCat));
    }
  };

  const handleStatusChange = (nextStatus: ObservationStatus) => {
    setStatus(nextStatus);
    const today = getTodayLocalDate();
    if (nextStatus === 'Closed') {
      if (!closedDate) setClosedDate(today);
      if (!replyDate) setReplyDate(today);
      if (!verifiedBy) setVerifiedBy(projectConfig.safetyOfficer);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refNo.trim()) {
      setActiveTab('observation');
      setFormError('Please enter a tracking number (e.g. UCUA-2026-001).');
      return;
    }
    if (!subcontractorCompany.trim()) {
      setActiveTab('observation');
      setFormError('Please enter the subcontractor company name.');
      return;
    }
    if (!description.trim()) {
      setActiveTab('observation');
      setFormError('Please provide a description of the observation.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const nowIso = new Date().toISOString();
      const trimmedCompany = subcontractorCompany.trim();
      const trimmedPic = subcontractorPic.trim();

      if (
        saveNewSubcontractor &&
        trimmedCompany &&
        !subcontractors.some((s) => s.companyName.trim().toLowerCase() === trimmedCompany.toLowerCase())
      ) {
        await onQuickAddSubcontractor({
          id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          companyName: trimmedCompany,
          tradeScope: '',
          picName: trimmedPic,
          phone: '',
          email: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      const record: ObservationRecord = {
        id: initialRecord?.id || `ucua-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        refNo: refNo.trim(),
        date,
        time,
        classification,
        isHighRisk: classification === 'Good Practice' ? false : isHighRisk,
        category,
        location: location.trim(),
        mainContractor: mainContractor.trim() || projectConfig.mainContractor,
        subcontractorCompany: trimmedCompany,
        subcontractorPic: trimmedPic,
        description: description.trim(),
        beforePhotos,
        status,
        reply: {
          actionTaken: actionTaken.trim(),
          replyDate: replyDate.trim(),
          repliedBy: repliedBy.trim(),
          afterPhotos,
          supervisorComment: supervisorComment.trim(),
          verifiedBy: verifiedBy.trim(),
          closedDate: status === 'Closed' ? (closedDate || getTodayLocalDate()) : '',
        },
        createdAt: initialRecord?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      await onSave(record);
      onClose();
    } catch {
      setFormError('Unable to save observation. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="observation-modal-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-xl overflow-hidden h-[94dvh] sm:h-auto sm:max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="min-w-0">
            <h2 id="observation-modal-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {initialRecord ? `Edit UCUA ${initialRecord.refNo}` : 'Log UCUA Observation'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {projectConfig.projectName} · {projectConfig.siteLocation}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-4 sm:px-6 pt-2 pb-0 border-b border-slate-200 bg-white flex items-center gap-4 sm:gap-6 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('observation')}
            className={`min-h-[44px] pb-2.5 pt-1 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'observation'
                ? 'border-amber-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            1. Observation Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reply')}
            className={`min-h-[44px] pb-2.5 pt-1 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'reply'
                ? 'border-amber-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            2. Reply &amp; Closure ({status})
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {formError && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {formError}
            </div>
          )}

          {activeTab === 'observation' ? (
            <div className="space-y-5">
              {/* Classification Segmented Control */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Observation Classification
                </label>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
                  {(['Hazard', 'Unsafe Act', 'Good Practice'] as EntryClassification[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleClassificationChange(type)}
                      className={`py-2 px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        classification === type
                          ? type === 'Good Practice'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : type === 'Hazard'
                              ? 'bg-red-700 text-white shadow-sm'
                              : 'bg-amber-600 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date, Time, Ref No */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observation Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Observation Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tracking No. *
                  </label>
                  <input
                    type="text"
                    value={refNo}
                    onChange={(e) => setRefNo(e.target.value)}
                    placeholder={`e.g. ${projectConfig.referencePrefix || 'UCUA'}-${date.slice(0, 4) || new Date().getFullYear()}-001`}
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                  <span className="block text-[11px] text-slate-500 mt-1">
                    Example: {projectConfig.referencePrefix || 'UCUA'}-{date.slice(0, 4) || new Date().getFullYear()}-001
                  </span>
                </div>
              </div>

              {/* Category + High Risk Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Hazard / Safety Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as HazardCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  >
                    {HAZARD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="flex items-center gap-2.5 px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={classification === 'Good Practice' ? false : isHighRisk}
                      disabled={classification === 'Good Practice'}
                      onChange={(e) => setIsHighRisk(e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                    <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                      High Risk Activity
                    </span>
                  </label>
                </div>
              </div>

              {/* Registered Subcontractor Quick Selector */}
              {subcontractors.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select from Subcontractor Register
                  </label>
                  <select
                    value={
                      subcontractors.find(
                        (s) => s.companyName.trim().toLowerCase() === subcontractorCompany.trim().toLowerCase()
                      )?.id || ''
                    }
                    onChange={(e) => {
                      const chosen = subcontractors.find((s) => s.id === e.target.value);
                      if (chosen) {
                        setSubcontractorCompany(chosen.companyName);
                        if (chosen.picName) setSubcontractorPic(chosen.picName);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  >
                    <option value="">-- Choose registered subcontractor (or type below) --</option>
                    {subcontractors.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.companyName}
                        {sub.picName ? ` — PIC: ${sub.picName}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Company Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subcontractor Company Name *
                  </label>
                  <input
                    type="text"
                    value={subcontractorCompany}
                    onChange={(e) => setSubcontractorCompany(e.target.value)}
                    placeholder="Enter subcontractor company name"
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subcontractor Person-in-Charge (PIC)
                  </label>
                  <input
                    type="text"
                    value={subcontractorPic}
                    onChange={(e) => setSubcontractorPic(e.target.value)}
                    placeholder="Enter subcontractor PIC name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
              </div>

              {subcontractorCompany.trim() &&
                !subcontractors.some(
                  (s) => s.companyName.trim().toLowerCase() === subcontractorCompany.trim().toLowerCase()
                ) && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={saveNewSubcontractor}
                      onChange={(e) => setSaveNewSubcontractor(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-600"
                    />
                    Save &ldquo;{subcontractorCompany.trim()}&rdquo; to Subcontractor Name Register for future logs
                  </label>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Site Location / Block / Level
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Block / Level / Grid"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Main Contractor
                  </label>
                  <input
                    type="text"
                    value={mainContractor}
                    onChange={(e) => setMainContractor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {classification === 'Good Practice'
                    ? 'Good Practice Description & Commendation *'
                    : 'Hazard / Unsafe Act Identification Description *'}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder={
                    classification === 'Good Practice'
                      ? 'Describe the positive safety behavior, compliant setup, or proactive housekeeping observed...'
                      : 'Describe the exact hazard, unsafe act, risk exposure, and required corrective action...'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              {/* Before Photos */}
              <PhotoUploader
                label={classification === 'Good Practice' ? 'Photo Evidence' : 'Before-Action Photo Proof'}
                helperText="Upload photo(s) showing the site condition observed."
                photos={beforePhotos}
                onChange={setBeforePhotos}
              />
            </div>
          ) : (
            <div className="space-y-5">
              {/* Status Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Case Resolution Status
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg max-w-xs">
                  {(['Open', 'Closed'] as ObservationStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      className={`py-2 px-4 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        status === st
                          ? st === 'Closed'
                            ? 'bg-emerald-700 text-white shadow-sm'
                            : 'bg-red-700 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Corrective Action Taken */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subcontractor Corrective Action Taken
                </label>
                <textarea
                  rows={3}
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="Describe the rectification works completed by the subcontractor to eliminate the hazard..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subcontractor Reply By
                  </label>
                  <input
                    type="text"
                    value={repliedBy}
                    onChange={(e) => setRepliedBy(e.target.value)}
                    placeholder="Name & designation of subcontractor responder"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Action Completion / Reply Date
                  </label>
                  <input
                    type="date"
                    value={replyDate}
                    onChange={(e) => setReplyDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 tabular-nums"
                  />
                </div>
              </div>

              {/* After Action Photos */}
              <PhotoUploader
                label="After-Action Photo Proof"
                helperText="Upload photo(s) confirming the hazard has been rectified and made safe."
                photos={afterPhotos}
                onChange={setAfterPhotos}
              />

              {/* Supervisor Comment Section */}
              <div className="pt-3 border-t border-slate-200 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Safety Supervisor Verification Comment Section
                  </label>
                  <textarea
                    rows={2}
                    value={supervisorComment}
                    onChange={(e) => setSupervisorComment(e.target.value)}
                    placeholder="Site safety supervisor inspection remarks, stop-work instructions, or closure sign-off notes..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Verified By (Main Contractor Safety)
                    </label>
                    <input
                      type="text"
                      value={verifiedBy}
                      onChange={(e) => setVerifiedBy(e.target.value)}
                      placeholder={projectConfig.safetyOfficer}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Closure Date
                    </label>
                    <input
                      type="date"
                      value={closedDate}
                      onChange={(e) => setClosedDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500 text-center sm:text-left">
              {activeTab === 'observation' ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('reply')}
                  className="min-h-[40px] px-2 text-amber-700 font-semibold hover:underline cursor-pointer"
                >
                  Next: Subcontractor Reply &amp; Closure →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('observation')}
                  className="min-h-[40px] px-2 text-slate-600 font-semibold hover:underline cursor-pointer"
                >
                  ← Back to Observation Details
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[44px] sm:min-h-0 px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : initialRecord ? 'Save Changes' : 'Submit Observation'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
