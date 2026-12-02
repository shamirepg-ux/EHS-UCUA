import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Trash2, X } from 'lucide-react';
import { ObservationRecord, ObservationStatus, ProjectConfig } from '../types/safety';
import { getTodayLocalDate } from '../utils/dateFilters';
import { PhotoUploader } from './PhotoUploader';

interface ObservationDetailDrawerProps {
  record: ObservationRecord | null;
  projectConfig: ProjectConfig;
  onClose: () => void;
  onEditFull: (record: ObservationRecord) => void;
  onSaveReply: (updated: ObservationRecord) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const ObservationDetailDrawer: React.FC<ObservationDetailDrawerProps> = ({
  record,
  projectConfig,
  onClose,
  onEditFull,
  onSaveReply,
  onDelete,
}) => {
  const [actionTaken, setActionTaken] = useState('');
  const [repliedBy, setRepliedBy] = useState('');
  const [replyDate, setReplyDate] = useState('');
  const [afterPhotos, setAfterPhotos] = useState<ObservationRecord['reply']['afterPhotos']>([]);
  const [supervisorComment, setSupervisorComment] = useState('');
  const [verifiedBy, setVerifiedBy] = useState('');
  const [status, setStatus] = useState<ObservationStatus>('Open');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');

  useEffect(() => {
    if (!record) return;
    setActionTaken(record.reply.actionTaken);
    setRepliedBy(record.reply.repliedBy);
    setReplyDate(record.reply.replyDate || getTodayLocalDate());
    setAfterPhotos(record.reply.afterPhotos);
    setSupervisorComment(record.reply.supervisorComment);
    setVerifiedBy(record.reply.verifiedBy || projectConfig.safetyOfficer);
    setStatus(record.status);
    setConfirmDelete(false);
    setSaveFeedback('');
  }, [record, projectConfig.safetyOfficer]);

  if (!record) return null;

  const handleSaveReplySubmit = async (targetStatus: ObservationStatus) => {
    setIsSaving(true);
    setSaveFeedback('');
    try {
      const today = getTodayLocalDate();
      const updated: ObservationRecord = {
        ...record,
        status: targetStatus,
        reply: {
          actionTaken: actionTaken.trim(),
          repliedBy: repliedBy.trim(),
          replyDate: replyDate || today,
          afterPhotos,
          supervisorComment: supervisorComment.trim(),
          verifiedBy: targetStatus === 'Closed' ? (verifiedBy.trim() || projectConfig.safetyOfficer) : verifiedBy.trim(),
          closedDate: targetStatus === 'Closed' ? (record.reply.closedDate || today) : '',
        },
        updatedAt: new Date().toISOString(),
      };
      await onSaveReply(updated);
      setStatus(targetStatus);
      setSaveFeedback(targetStatus === 'Closed' ? 'Case closed and verified.' : 'Reply saved.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    await onDelete(record.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
              <span className="font-semibold text-slate-900">{record.refNo}</span>
              <span aria-hidden="true">·</span>
              <span>{record.date} {record.time}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-sans font-semibold ${
                  status === 'Closed' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {status}
              </span>
            </div>
            <h2 id="drawer-title" className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
              {record.category}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditFull(record)}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Metadata Summary Grid */}
          <div className="grid grid-cols-2 gap-4 pb-5 border-b border-slate-200 text-sm">
            <div>
              <span className="block text-xs text-slate-500">Classification</span>
              <span className="font-semibold text-slate-900">
                {record.classification}
                {record.isHighRisk ? ' — High Risk Activity' : ''}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Location / Zone</span>
              <span className="font-medium text-slate-900">{record.location || 'Not specified'}</span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Subcontractor Company</span>
              <span className="font-semibold text-slate-900">{record.subcontractorCompany}</span>
              {record.subcontractorPic && (
                <span className="block text-xs text-slate-500 mt-0.5">PIC: {record.subcontractorPic}</span>
              )}
            </div>
            <div>
              <span className="block text-xs text-slate-500">Main Contractor</span>
              <span className="font-medium text-slate-900">{record.mainContractor}</span>
            </div>
          </div>

          {/* Section 1: Identification & Before Proof */}
          <div className="space-y-3 pb-6 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              1. Hazard / Observation Identification
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {record.description}
            </p>

            {record.beforePhotos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {record.beforePhotos.map((photo) => (
                  <figure key={photo.id} className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                    <div className="aspect-[4/3] bg-slate-100">
                      <img
                        src={photo.dataUrl}
                        alt={photo.caption || 'Before action photo'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {photo.caption && (
                      <figcaption className="px-2.5 py-1.5 text-xs text-slate-600 border-t border-slate-200 bg-white">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No before-action photo attached.</p>
            )}
          </div>

          {/* Section 2: Subcontractor Reply & Closure */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-bold text-slate-900">
                2. Subcontractor Action Taken &amp; Closure
              </h3>
              {saveFeedback && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {saveFeedback}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Corrective Action Taken (Subcontractor Reply)
              </label>
              <textarea
                rows={3}
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="Enter details of corrective action completed by subcontractor..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Replied By (Subcontractor)
                </label>
                <input
                  type="text"
                  value={repliedBy}
                  onChange={(e) => setRepliedBy(e.target.value)}
                  placeholder="Subcontractor supervisor name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Action / Reply Date
                </label>
                <input
                  type="date"
                  value={replyDate}
                  onChange={(e) => setReplyDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 tabular-nums"
                />
              </div>
            </div>

            <PhotoUploader
              label="After-Action Photo Proof"
              helperText="Attach verification photo(s) after rectification."
              photos={afterPhotos}
              onChange={setAfterPhotos}
            />

            <div className="pt-2 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Safety Supervisor Verification Comment
                </label>
                <textarea
                  rows={2}
                  value={supervisorComment}
                  onChange={(e) => setSupervisorComment(e.target.value)}
                  placeholder="Add verification remarks or follow-up comment..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Verified By
                </label>
                <input
                  type="text"
                  value={verifiedBy}
                  onChange={(e) => setVerifiedBy(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200 bg-slate-50 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex justify-center sm:justify-start">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Entry
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-red-700">Confirm delete?</span>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveReplySubmit('Open')}
              className="min-h-[44px] sm:min-h-0 px-3 sm:px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {status === 'Closed' ? 'Reopen & Save' : 'Keep Open'}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSaveReplySubmit('Closed')}
              className="min-h-[44px] sm:min-h-0 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-xl sm:rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {status === 'Closed' ? 'Update Closed' : 'Verify & Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
