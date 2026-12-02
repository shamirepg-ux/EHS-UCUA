import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, RotateCcw, Upload } from 'lucide-react';
import {
  DEFAULT_PROJECT_CONFIG,
  ObservationRecord,
  ProjectConfig,
  SubcontractorRecord,
} from '../types/safety';
import { compressImageFile } from '../utils/imageUtils';

interface ProjectSettingsViewProps {
  config: ProjectConfig;
  records: ObservationRecord[];
  subcontractors: SubcontractorRecord[];
  onSaveConfig: (nextConfig: ProjectConfig) => Promise<void>;
  onImportRecords: (records: ObservationRecord[], subcontractors?: SubcontractorRecord[]) => Promise<void>;
  onClearAll: () => Promise<void>;
}

export const ProjectSettingsView: React.FC<ProjectSettingsViewProps> = ({
  config,
  records,
  subcontractors,
  onSaveConfig,
  onImportRecords,
  onClearAll,
}) => {
  const [form, setForm] = useState<ProjectConfig>(config);
  const [savedMsg, setSavedMsg] = useState('');
  const [dataMsg, setDataMsg] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig(form);
    setSavedMsg('Project header settings saved. All PDF and Word exports will use this header.');
    setTimeout(() => setSavedMsg(''), 4000);
  };

  const handleResetHeaderDefaults = async () => {
    setForm(DEFAULT_PROJECT_CONFIG);
    await onSaveConfig(DEFAULT_PROJECT_CONFIG);
    setSavedMsg('Restored default DayOne BTP / Banting Technology Park / EPG Engineering System header.');
  };

  const handleLogoUpload = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    const dataUrl = await compressImageFile(files[0], 400, 0.85);
    setForm((prev) => ({ ...prev, projectLogoDataUrl: dataUrl }));
  };

  const handleBackupDownload = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      projectConfig: config,
      observations: records,
      subcontractors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `UCUA_Backup_${config.projectName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDataMsg('JSON backup downloaded.');
  };

  const handleBackupImport = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    try {
      const text = await files[0].text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.observations)) {
        const importedSubs = Array.isArray(parsed.subcontractors) ? parsed.subcontractors : undefined;
        await onImportRecords(parsed.observations, importedSubs);
        if (parsed.projectConfig) {
          setForm(parsed.projectConfig);
          await onSaveConfig(parsed.projectConfig);
        }
        setDataMsg(`Imported ${parsed.observations.length} observation records successfully.`);
      } else {
        setDataMsg('Invalid backup file format.');
      }
    } catch {
      setDataMsg('Could not read backup JSON file.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-4xl space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-900">Project Header &amp; Data Settings</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Configure the project header that prints automatically at the top of your exported PDF and Word reports.
        </p>
      </div>

      {/* Live Header Preview */}
      <div className="border border-slate-300 border-t-4 border-t-amber-600 rounded-2xl sm:rounded-xl overflow-hidden bg-slate-50">
        <div className="text-slate-900 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            {form.projectLogoDataUrl && (
              <img
                src={form.projectLogoDataUrl}
                alt="Project Logo"
                className="h-10 w-10 object-contain bg-white border border-slate-200 rounded p-1"
              />
            )}
            <div>
              <div className="text-base font-bold text-slate-900">{form.projectName || 'DayOne BTP'}</div>
              <div className="text-xs text-slate-600">
                {form.siteLocation || 'Banting Technology Park'} · {form.companySystem || 'EPG Engineering System'}
              </div>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-xs font-bold text-amber-700">U SEE U ACT</div>
            <div className="text-[11px] text-slate-500">Header Print Preview</div>
          </div>
        </div>
      </div>

      {/* Project Header Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Project Header Details</h2>
          <button
            type="button"
            onClick={handleResetHeaderDefaults}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to DayOne BTP Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Project Name</label>
            <input
              type="text"
              value={form.projectName}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Site Location</label>
            <input
              type="text"
              value={form.siteLocation}
              onChange={(e) => setForm({ ...form, siteLocation: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Company / Engineering System</label>
            <input
              type="text"
              value={form.companySystem}
              onChange={(e) => setForm({ ...form, companySystem: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Main Contractor</label>
            <input
              type="text"
              value={form.mainContractor}
              onChange={(e) => setForm({ ...form, mainContractor: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Site Safety Supervisor</label>
            <input
              type="text"
              value={form.safetyOfficer}
              onChange={(e) => setForm({ ...form, safetyOfficer: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reference Prefix</label>
            <input
              type="text"
              value={form.referencePrefix}
              onChange={(e) => setForm({ ...form, referencePrefix: e.target.value })}
              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm font-mono border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Report Document Title</label>
          <input
            type="text"
            value={form.reportTitle}
            onChange={(e) => setForm({ ...form, reportTitle: e.target.value })}
            className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm border border-slate-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="min-h-[44px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {form.projectLogoDataUrl ? 'Change Project Logo' : 'Upload Project Logo (Optional)'}
            </button>
            {form.projectLogoDataUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, projectLogoDataUrl: undefined })}
                className="min-h-[44px] sm:min-h-0 px-2 text-xs font-medium text-red-700 hover:underline cursor-pointer"
              >
                Remove Logo
              </button>
            )}
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleLogoUpload(e.target.files)}
            />
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2.5 sm:py-2 text-sm sm:text-xs font-semibold text-white bg-slate-900 rounded-xl sm:rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Save Project Header
          </button>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </div>
        )}
      </form>

      {/* Local Data Backup & Management */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Offline Data Backup &amp; Register Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Observations and compressed photos are saved locally in your browser. Export a JSON backup anytime to archive or transfer to another device.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Backup Records (JSON)
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore Backup (JSON)
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => handleBackupImport(e.target.files)}
          />

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-xl sm:rounded-lg cursor-pointer sm:ml-auto"
            >
              Clear All Observations
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto pt-1 sm:pt-0">
              <span className="text-xs text-red-700 font-medium">Delete all {records.length} records?</span>
              <button
                type="button"
                onClick={async () => {
                  await onClearAll();
                  setConfirmClear(false);
                  setDataMsg('All observation records cleared.');
                }}
                className="min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-lg sm:rounded-md hover:bg-red-800 cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] sm:min-h-0 px-2.5 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {dataMsg && <p className="text-xs font-semibold text-emerald-700">{dataMsg}</p>}
      </div>
    </div>
  );
};
