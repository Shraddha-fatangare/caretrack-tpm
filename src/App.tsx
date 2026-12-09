import React, { useMemo, useState } from 'react';
import { CareTrackProvider, useCareTrack } from './store/CareTrackContext';
import { ActiveTab, ROLE_TABS, Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { NurseView } from './components/views/NurseView';
import { DoctorView } from './components/views/DoctorView';
import { AdminView } from './components/views/AdminView';
import { ManagementView } from './components/views/ManagementView';
import { AuditLogView } from './components/views/AuditLogView';
import { PatientDetailModal } from './components/common/PatientDetailModal';
import { FacilitySettingsModal } from './components/common/FacilitySettingsModal';
import { ToastContainer } from './components/common/ToastContainer';

const CareTrackShell: React.FC = () => {
  const { activeRole } = useCareTrack();
  const [activeTab, setActiveTab] = useState<ActiveTab>('role_primary');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const pageTitle = useMemo(() => {
    if (activeTab === 'audit_log') return 'Facility Audit Log';
    const found = ROLE_TABS[activeRole].find((t) => t.id === activeTab);
    return found ? found.label : ROLE_TABS[activeRole][0].label;
  }, [activeRole, activeTab]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-72">
        <Topbar
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          pageTitle={pageTitle}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            {activeTab === 'audit_log' ? (
              <AuditLogView />
            ) : activeRole === 'nurse' ? (
              <NurseView
                activeTab={activeTab}
                onSelectPatient={(id) => setSelectedPatientId(id)}
              />
            ) : activeRole === 'doctor' ? (
              <DoctorView
                activeTab={activeTab}
                onSelectPatient={(id) => setSelectedPatientId(id)}
              />
            ) : activeRole === 'admin' ? (
              <AdminView
                activeTab={activeTab}
                onSelectPatient={(id) => setSelectedPatientId(id)}
              />
            ) : (
              <ManagementView
                activeTab={activeTab}
                onNavigateAudit={() => setActiveTab('audit_log')}
              />
            )}
          </div>
        </main>
      </div>

      <PatientDetailModal
        patientId={selectedPatientId}
        onClose={() => setSelectedPatientId(null)}
      />

      <FacilitySettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <CareTrackProvider>
      <CareTrackShell />
    </CareTrackProvider>
  );
}

export default App;
