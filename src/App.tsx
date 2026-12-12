import { useEffect, useState } from 'react';
import {
  INITIAL_BEDS,
  INITIAL_INVENTORY,
  INITIAL_PATIENTS,
  INITIAL_STAFF,
} from './data/initialData';
import { Bed, InventoryItem, NavSection, Patient, StaffMember } from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { BedsView } from './components/BedsView';
import { StaffView } from './components/StaffView';
import { InventoryView } from './components/InventoryView';
import { PatientsView } from './components/PatientsView';
import { ConfirmDialog } from './components/ConfirmDialog';

const STORAGE_KEYS = {
  beds: 'medtrack_beds_v1',
  staff: 'medtrack_staff_v1',
  inventory: 'medtrack_inventory_v1',
  patients: 'medtrack_patients_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [beds, setBeds] = useState<Bed[]>(() =>
    loadFromStorage(STORAGE_KEYS.beds, INITIAL_BEDS)
  );
  const [staff, setStaff] = useState<StaffMember[]>(() =>
    loadFromStorage(STORAGE_KEYS.staff, INITIAL_STAFF)
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.inventory, INITIAL_INVENTORY)
  );
  const [patients, setPatients] = useState<Patient[]>(() =>
    loadFromStorage(STORAGE_KEYS.patients, INITIAL_PATIENTS)
  );

  // Add modals triggered by Header CTA
  const [isAddBedOpen, setIsAddBedOpen] = useState(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isAddInventoryOpen, setIsAddInventoryOpen] = useState(false);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.beds, JSON.stringify(beds));
  }, [beds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.patients, JSON.stringify(patients));
  }, [patients]);

  // Bed Handlers
  const handleAddBed = (newBed: Omit<Bed, 'id'>) => {
    setBeds((prev) => [...prev, { ...newBed, id: makeId('bed') }]);
  };

  const handleUpdateBed = (updated: Bed) => {
    setBeds((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    if (updated.status !== 'Occupied') {
      setPatients((prev) =>
        prev.map((p) =>
          p.assignedBedId === updated.id ? { ...p, assignedBedId: undefined } : p
        )
      );
    }
  };

  const handleDeleteBed = (bedId: string) => {
    setBeds((prev) => prev.filter((b) => b.id !== bedId));
    setPatients((prev) =>
      prev.map((p) => (p.assignedBedId === bedId ? { ...p, assignedBedId: undefined } : p))
    );
  };

  const handleAllocateBed = (
    bedId: string,
    patientId: string | null,
    customPatientName: string
  ) => {
    const today = new Date().toISOString().split('T')[0];

    if (patientId) {
      const targetPatient = patients.find((p) => p.id === patientId);
      if (!targetPatient) return;

      setBeds((prev) =>
        prev.map((b) => {
          if (b.id === bedId) {
            return {
              ...b,
              status: 'Occupied',
              patientId: targetPatient.id,
              patientName: targetPatient.name,
              admittedDate: today,
            };
          }
          if (b.id === targetPatient.assignedBedId) {
            return {
              ...b,
              status: 'Available',
              patientId: undefined,
              patientName: undefined,
              admittedDate: undefined,
            };
          }
          return b;
        })
      );

      setPatients((prev) =>
        prev.map((p) =>
          p.id === targetPatient.id
            ? {
                ...p,
                assignedBedId: bedId,
                status: p.status === 'Discharged' ? 'Admitted' : p.status,
              }
            : p
        )
      );
    } else if (customPatientName) {
      const newPatientId = makeId('pat');
      const newPatientCode = `PAT-${1001 + patients.length}`;
      const defaultDoctor = staff.find((s) => s.role === 'Doctor')?.id ?? '';

      setPatients((prev) => [
        {
          id: newPatientId,
          patientCode: newPatientCode,
          name: customPatientName,
          age: 35,
          gender: 'Other',
          bloodGroup: 'O+',
          contact: '—',
          diagnosis: 'Inpatient Admission',
          assignedDoctorId: defaultDoctor,
          assignedBedId: bedId,
          admissionDate: today,
          status: 'Admitted',
        },
        ...prev,
      ]);

      setBeds((prev) =>
        prev.map((b) =>
          b.id === bedId
            ? {
                ...b,
                status: 'Occupied',
                patientId: newPatientId,
                patientName: customPatientName,
                admittedDate: today,
              }
            : b
        )
      );
    }
  };

  const handleDischargeBed = (bedId: string) => {
    const targetBed = beds.find((b) => b.id === bedId);
    setBeds((prev) =>
      prev.map((b) =>
        b.id === bedId
          ? {
              ...b,
              status: 'Available',
              patientId: undefined,
              patientName: undefined,
              admittedDate: undefined,
            }
          : b
      )
    );

    if (targetBed?.patientId) {
      setPatients((prev) =>
        prev.map((p) =>
          p.id === targetBed.patientId
            ? { ...p, assignedBedId: undefined, status: 'Discharged' }
            : p
        )
      );
    }
  };

  // Staff Handlers
  const handleAddStaff = (member: Omit<StaffMember, 'id'>) => {
    setStaff((prev) => [...prev, { ...member, id: makeId('st') }]);
  };

  const handleUpdateStaff = (updated: StaffMember) => {
    setStaff((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteStaff = (id: string) => {
    setStaff((prev) => prev.filter((s) => s.id !== id));
  };

  // Inventory Handlers
  const handleAddItem = (item: Omit<InventoryItem, 'id'>) => {
    setInventory((prev) => [...prev, { ...item, id: makeId('inv') }]);
  };

  const handleUpdateItem = (updated: InventoryItem) => {
    setInventory((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  };

  const handleDeleteItem = (id: string) => {
    setInventory((prev) => prev.filter((i) => i.id !== id));
  };

  const handleAdjustQuantity = (id: string, delta: number) => {
    const today = new Date().toISOString().split('T')[0];
    setInventory((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(0, item.quantity + delta), lastUpdated: today }
          : item
      )
    );
  };

  // Patient Handlers
  const handleAddPatient = (newPatient: Omit<Patient, 'id'>) => {
    const id = makeId('pat');
    const created: Patient = { ...newPatient, id };
    setPatients((prev) => [created, ...prev]);

    if (created.assignedBedId && created.status !== 'Discharged') {
      setBeds((prev) =>
        prev.map((b) =>
          b.id === created.assignedBedId
            ? {
                ...b,
                status: 'Occupied',
                patientId: id,
                patientName: created.name,
                admittedDate: created.admissionDate,
              }
            : b
        )
      );
    }
  };

  const handleUpdatePatient = (updated: Patient) => {
    const previous = patients.find((p) => p.id === updated.id);
    setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

    const prevBedId = previous?.assignedBedId;
    const nextBedId = updated.status === 'Discharged' ? undefined : updated.assignedBedId;

    if (prevBedId !== nextBedId || (nextBedId && previous?.name !== updated.name)) {
      setBeds((prev) =>
        prev.map((b) => {
          if (b.id === prevBedId && b.id !== nextBedId) {
            return {
              ...b,
              status: 'Available',
              patientId: undefined,
              patientName: undefined,
              admittedDate: undefined,
            };
          }
          if (b.id === nextBedId) {
            return {
              ...b,
              status: 'Occupied',
              patientId: updated.id,
              patientName: updated.name,
              admittedDate: updated.admissionDate,
            };
          }
          return b;
        })
      );
    }
  };

  const handleDeletePatient = (id: string) => {
    const target = patients.find((p) => p.id === id);
    setPatients((prev) => prev.filter((p) => p.id !== id));
    if (target?.assignedBedId) {
      setBeds((prev) =>
        prev.map((b) =>
          b.id === target.assignedBedId
            ? {
                ...b,
                status: 'Available',
                patientId: undefined,
                patientName: undefined,
                admittedDate: undefined,
              }
            : b
        )
      );
    }
  };

  const handleResetDemoData = () => {
    setBeds(INITIAL_BEDS);
    setStaff(INITIAL_STAFF);
    setInventory(INITIAL_INVENTORY);
    setPatients(INITIAL_PATIENTS);
  };

  const headerAction = (() => {
    switch (activeSection) {
      case 'beds':
        return { label: 'Add Bed', handler: () => setIsAddBedOpen(true) };
      case 'staff':
        return { label: 'Add Staff', handler: () => setIsAddStaffOpen(true) };
      case 'inventory':
        return { label: 'Add Item', handler: () => setIsAddInventoryOpen(true) };
      case 'patients':
        return { label: 'Add Patient', handler: () => setIsAddPatientOpen(true) };
      default:
        return {
          label: 'Add Patient',
          handler: () => {
            setActiveSection('patients');
            setIsAddPatientOpen(true);
          },
        };
    }
  })();

  return (
    <div className="flex min-h-screen bg-slate-50/50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onRequestReset={() => setIsResetConfirmOpen(true)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeSection={activeSection}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onPrimaryAction={headerAction.handler}
          primaryActionLabel={headerAction.label}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            {activeSection === 'dashboard' && (
              <DashboardView
                beds={beds}
                staff={staff}
                inventory={inventory}
                patients={patients}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === 'beds' && (
              <BedsView
                beds={beds}
                patients={patients}
                isAddModalOpen={isAddBedOpen}
                onCloseAddModal={() => setIsAddBedOpen(false)}
                onAddBed={handleAddBed}
                onUpdateBed={handleUpdateBed}
                onDeleteBed={handleDeleteBed}
                onAllocateBed={handleAllocateBed}
                onDischargeBed={handleDischargeBed}
              />
            )}

            {activeSection === 'staff' && (
              <StaffView
                staff={staff}
                isAddModalOpen={isAddStaffOpen}
                onCloseAddModal={() => setIsAddStaffOpen(false)}
                onAddStaff={handleAddStaff}
                onUpdateStaff={handleUpdateStaff}
                onDeleteStaff={handleDeleteStaff}
              />
            )}

            {activeSection === 'inventory' && (
              <InventoryView
                inventory={inventory}
                isAddModalOpen={isAddInventoryOpen}
                onCloseAddModal={() => setIsAddInventoryOpen(false)}
                onAddItem={handleAddItem}
                onUpdateItem={handleUpdateItem}
                onDeleteItem={handleDeleteItem}
                onAdjustQuantity={handleAdjustQuantity}
              />
            )}

            {activeSection === 'patients' && (
              <PatientsView
                patients={patients}
                beds={beds}
                staff={staff}
                isAddModalOpen={isAddPatientOpen}
                onCloseAddModal={() => setIsAddPatientOpen(false)}
                onAddPatient={handleAddPatient}
                onUpdatePatient={handleUpdatePatient}
                onDeletePatient={handleDeletePatient}
              />
            )}
          </div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleResetDemoData}
        title="Reset Demo Data"
        message="This will restore all beds, staff, equipment, medicine stock, and dummy patient records back to the initial sample dataset."
        confirmLabel="Reset Data"
      />
    </div>
  );
}
