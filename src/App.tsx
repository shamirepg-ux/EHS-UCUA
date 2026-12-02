import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  DEFAULT_PROJECT_CONFIG,
  ObservationRecord,
  ProjectConfig,
  SubcontractorRecord,
} from './types/safety';
import {
  clearAllObservations,
  deleteObservation,
  deleteSubcontractor,
  loadObservations,
  loadProjectConfig,
  loadSubcontractors,
  saveAllObservations,
  saveAllSubcontractors,
  saveObservation,
  saveProjectConfig,
  saveSubcontractor,
  sortObservationsDesc,
  sortSubcontractorsAsc,
} from './utils/storage';
import { OverviewView } from './components/OverviewView';
import { ObservationLogView } from './components/ObservationLogView';
import { SubcontractorsView } from './components/SubcontractorsView';
import { ReportExportView } from './components/ReportExportView';
import { ProjectSettingsView } from './components/ProjectSettingsView';
import { ObservationModal } from './components/ObservationModal';
import { ObservationDetailDrawer } from './components/ObservationDetailDrawer';
import { HowToUseView } from './components/HowToUseView';

type ActiveView = 'overview' | 'log' | 'subcontractors' | 'reports' | 'settings' | 'guide';

const NAV_ITEMS: {
  id: ActiveView;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'log', label: 'Observation Log', mobileLabel: 'Logs', icon: ClipboardList },
  { id: 'subcontractors', label: 'Subcontractors', mobileLabel: 'Subs', icon: Building2 },
  { id: 'reports', label: 'Reports & Export', mobileLabel: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Project Header', mobileLabel: 'Header', icon: Settings },
  { id: 'guide', label: 'How to Use', mobileLabel: 'Guide', icon: BookOpen },
];

const MOBILE_PRIMARY_TABS: ActiveView[] = ['overview', 'log', 'subcontractors', 'reports'];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [records, setRecords] = useState<ObservationRecord[]>([]);
  const [subcontractors, setSubcontractors] = useState<SubcontractorRecord[]>([]);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig>(DEFAULT_PROJECT_CONFIG);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ObservationRecord | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<ObservationRecord | null>(null);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const [loadedRecords, loadedSubs, loadedConfig] = await Promise.all([
          loadObservations(),
          loadSubcontractors(),
          loadProjectConfig(),
        ]);
        if (mounted) {
          setRecords(loadedRecords);
          setSubcontractors(loadedSubs);
          setProjectConfig(loadedConfig);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveObservation = async (record: ObservationRecord) => {
    await saveObservation(record);
    setRecords((prev) => {
      const exists = prev.some((r) => r.id === record.id);
      const next = exists
        ? prev.map((r) => (r.id === record.id ? record : r))
        : [record, ...prev];
      return sortObservationsDesc(next);
    });
    if (selectedRecord?.id === record.id) {
      setSelectedRecord(record);
    }
  };

  const handleDeleteObservation = async (id: string) => {
    await deleteObservation(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
    }
  };

  const handleSaveSubcontractor = async (sub: SubcontractorRecord) => {
    await saveSubcontractor(sub);
    setSubcontractors((prev) => {
      const exists = prev.some((s) => s.id === sub.id);
      const next = exists
        ? prev.map((s) => (s.id === sub.id ? sub : s))
        : [...prev, sub];
      return sortSubcontractorsAsc(next);
    });
  };

  const handleDeleteSubcontractor = async (id: string) => {
    await deleteSubcontractor(id);
    setSubcontractors((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveConfig = async (nextConfig: ProjectConfig) => {
    await saveProjectConfig(nextConfig);
    setProjectConfig(nextConfig);
  };

  const handleImportRecords = async (
    importedRecords: ObservationRecord[],
    importedSubs?: SubcontractorRecord[]
  ) => {
    await saveAllObservations(importedRecords);
    setRecords(sortObservationsDesc(importedRecords));
    if (importedSubs) {
      await saveAllSubcontractors(importedSubs);
      setSubcontractors(sortSubcontractorsAsc(importedSubs));
    }
  };

  const handleClearAll = async () => {
    await clearAllObservations();
    setRecords([]);
  };

  const openNewModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditModal = (record: ObservationRecord) => {
    setSelectedRecord(null);
    setEditingRecord(record);
    setModalOpen(true);
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeView)?.label || 'Overview';
  const openCount = records.filter((r) => r.status === 'Open').length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-800">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            U SEE U ACT
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.id === 'log' && openCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-amber-400">
                    {openCount}
                  </span>
                )}
                {item.id === 'subcontractors' && subcontractors.length > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {subcontractors.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="font-semibold text-slate-200 truncate">{projectConfig.projectName}</div>
          <div className="truncate">{projectConfig.siteLocation}</div>
          <div className="truncate text-slate-500">{projectConfig.companySystem}</div>
        </div>
      </aside>

      {/* Mobile Full Navigation Sheet Drawer (triggered from Top Menu or "More" button) */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-slate-900 text-slate-100 flex flex-col h-full shadow-xl">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                <span className="font-display text-base font-bold text-white">U SEE U ACT</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                      {item.label}
                    </span>
                    {item.id === 'log' && openCount > 0 && (
                      <span className="text-xs font-mono tabular-nums text-amber-400">{openCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-200">{projectConfig.projectName}</div>
              <div>{projectConfig.siteLocation}</div>
              <div className="text-slate-500">{projectConfig.companySystem}</div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header (Static on mobile so sticky budget is reserved for thumb bottom nav) */}
        <header className="no-print lg:sticky lg:top-0 z-30 h-14 lg:h-16 bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center text-slate-700 hover:text-slate-900 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm min-w-0 truncate">
              <span className="hidden sm:inline font-semibold text-slate-500 truncate">
                {projectConfig.projectName}
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <span className="font-bold sm:font-semibold text-slate-900 truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeView !== 'reports' && (
              <button
                type="button"
                onClick={() => setActiveView('reports')}
                className="hidden sm:inline-flex min-h-[40px] items-center px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Export Report
              </button>
            )}
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex min-h-[44px] lg:min-h-[40px] items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-amber-600 lg:bg-slate-900 rounded-xl lg:rounded-lg hover:bg-amber-700 lg:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log UCUA</span>
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 px-3.5 py-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {isLoading ? (
            <div className="space-y-4 sm:space-y-6 animate-pulse">
              <div className="h-28 bg-slate-200 rounded-xl" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="h-24 bg-slate-200 rounded-xl" />
                <div className="h-24 bg-slate-200 rounded-xl" />
                <div className="h-24 bg-slate-200 rounded-xl" />
                <div className="h-24 bg-slate-200 rounded-xl" />
              </div>
              <div className="h-64 bg-slate-200 rounded-xl" />
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  records={records}
                  projectConfig={projectConfig}
                  onNewObservation={openNewModal}
                  onOpenRecord={(rec) => setSelectedRecord(rec)}
                  onNavigate={(view) => setActiveView(view)}
                />
              )}

              {activeView === 'log' && (
                <ObservationLogView
                  records={records}
                  onNewObservation={openNewModal}
                  onSelectRecord={(rec) => setSelectedRecord(rec)}
                />
              )}

              {activeView === 'subcontractors' && (
                <SubcontractorsView
                  subcontractors={subcontractors}
                  records={records}
                  onSaveSubcontractor={handleSaveSubcontractor}
                  onDeleteSubcontractor={handleDeleteSubcontractor}
                />
              )}

              {activeView === 'reports' && (
                <ReportExportView records={records} projectConfig={projectConfig} />
              )}

              {activeView === 'settings' && (
                <ProjectSettingsView
                  config={projectConfig}
                  records={records}
                  subcontractors={subcontractors}
                  onSaveConfig={handleSaveConfig}
                  onImportRecords={handleImportRecords}
                  onClearAll={handleClearAll}
                />
              )}

              {activeView === 'guide' && (
                <HowToUseView
                  projectConfig={projectConfig}
                  onNavigate={(view) => setActiveView(view)}
                  onNewObservation={openNewModal}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (56px tall, <= 15% cap) */}
      <nav
        aria-label="Mobile primary navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16 px-1"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-lg transition-colors cursor-pointer ${
                isActive ? 'text-amber-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
                {item.mobileLabel}
              </span>
              {item.id === 'log' && openCount > 0 && (
                <span className="absolute top-1.5 right-3 text-[10px] font-mono font-bold text-red-700 tabular-nums">
                  {openCount}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center min-h-[44px] rounded-lg transition-colors cursor-pointer ${
            activeView === 'settings' || activeView === 'guide'
              ? 'text-amber-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
            More
          </span>
        </button>
      </nav>

      {/* Create / Edit Observation Modal */}
      <ObservationModal
        isOpen={modalOpen}
        initialRecord={editingRecord}
        existingRecords={records}
        subcontractors={subcontractors}
        projectConfig={projectConfig}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveObservation}
        onQuickAddSubcontractor={handleSaveSubcontractor}
      />

      {/* Observation Detail & Subcontractor Reply Drawer */}
      <ObservationDetailDrawer
        record={selectedRecord}
        projectConfig={projectConfig}
        onClose={() => setSelectedRecord(null)}
        onEditFull={openEditModal}
        onSaveReply={handleSaveObservation}
        onDelete={handleDeleteObservation}
      />
    </div>
  );
}
