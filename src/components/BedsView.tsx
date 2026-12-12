import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { Bed, BedStatus, Patient, WardType } from '../types';
import { StatusText } from './StatusText';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface BedsViewProps {
  beds: Bed[];
  patients: Patient[];
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onAddBed: (bed: Omit<Bed, 'id'>) => void;
  onUpdateBed: (bed: Bed) => void;
  onDeleteBed: (bedId: string) => void;
  onAllocateBed: (bedId: string, patientId: string | null, customPatientName: string) => void;
  onDischargeBed: (bedId: string) => void;
}

const WARDS: WardType[] = ['General Ward', 'ICU', 'Emergency', 'Pediatrics'];
const BED_STATUSES: BedStatus[] = ['Available', 'Occupied', 'Maintenance'];

export function BedsView({
  beds,
  patients,
  isAddModalOpen,
  onCloseAddModal,
  onAddBed,
  onUpdateBed,
  onDeleteBed,
  onAllocateBed,
  onDischargeBed,
}: BedsViewProps) {
  const [search, setSearch] = useState('');
  const [wardFilter, setWardFilter] = useState<'All' | WardType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | BedStatus>('All');

  const [editingBed, setEditingBed] = useState<Bed | null>(null);
  const [deletingBed, setDeletingBed] = useState<Bed | null>(null);
  const [allocatingBed, setAllocatingBed] = useState<Bed | null>(null);

  // Add/Edit Bed form state
  const [bedNumber, setBedNumber] = useState('');
  const [ward, setWard] = useState<WardType>('General Ward');
  const [floor, setFloor] = useState('1st Floor');
  const [status, setStatus] = useState<BedStatus>('Available');
  const [notes, setNotes] = useState('');

  // Allocate modal state
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [customPatientName, setCustomPatientName] = useState('');

  const unassignedPatients = useMemo(
    () => patients.filter((p) => !p.assignedBedId && p.status !== 'Discharged'),
    [patients]
  );

  const filteredBeds = useMemo(() => {
    return beds.filter((b) => {
      if (wardFilter !== 'All' && b.ward !== wardFilter) return false;
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchBed = b.bedNumber.toLowerCase().includes(q);
        const matchPatient = (b.patientName ?? '').toLowerCase().includes(q);
        const matchWard = b.ward.toLowerCase().includes(q);
        if (!matchBed && !matchPatient && !matchWard) return false;
      }
      return true;
    });
  }, [beds, wardFilter, statusFilter, search]);

  const openEditModal = (bed: Bed) => {
    setEditingBed(bed);
    setBedNumber(bed.bedNumber);
    setWard(bed.ward);
    setFloor(bed.floor);
    setStatus(bed.status);
    setNotes(bed.notes ?? '');
  };

  const resetAddForm = () => {
    setBedNumber('');
    setWard('General Ward');
    setFloor('1st Floor');
    setStatus('Available');
    setNotes('');
  };

  const handleSaveBed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bedNumber.trim()) return;

    if (editingBed) {
      onUpdateBed({
        ...editingBed,
        bedNumber: bedNumber.trim().toUpperCase(),
        ward,
        floor: floor.trim() || '1st Floor',
        status,
        patientId: status === 'Occupied' ? editingBed.patientId : undefined,
        patientName: status === 'Occupied' ? editingBed.patientName : undefined,
        admittedDate: status === 'Occupied' ? editingBed.admittedDate : undefined,
        notes: notes.trim() || undefined,
      });
      setEditingBed(null);
    } else {
      onAddBed({
        bedNumber: bedNumber.trim().toUpperCase(),
        ward,
        floor: floor.trim() || '1st Floor',
        status,
        notes: notes.trim() || undefined,
      });
      resetAddForm();
      onCloseAddModal();
    }
  };

  const openAllocateModal = (bed: Bed) => {
    setAllocatingBed(bed);
    setSelectedPatientId(unassignedPatients[0]?.id ?? 'custom');
    setCustomPatientName('');
  };

  const handleConfirmAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocatingBed) return;
    if (selectedPatientId && selectedPatientId !== 'custom') {
      onAllocateBed(allocatingBed.id, selectedPatientId, '');
    } else if (customPatientName.trim()) {
      onAllocateBed(allocatingBed.id, null, customPatientName.trim());
    } else {
      return;
    }
    setAllocatingBed(null);
  };

  const isFormOpen = isAddModalOpen || editingBed !== null;

  return (
    <div className="space-y-5">
      {/* Ward Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {WARDS.map((w) => {
          const wBeds = beds.filter((b) => b.ward === w);
          const avail = wBeds.filter((b) => b.status === 'Available').length;
          return (
            <button
              key={w}
              type="button"
              onClick={() => setWardFilter(wardFilter === w ? 'All' : w)}
              className={`rounded-lg border p-3.5 text-left transition-colors ${
                wardFilter === w
                  ? 'border-sky-500 bg-sky-50/50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-medium text-slate-500">{w}</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900 tabular-nums">{avail}</span>
                <span className="text-xs text-slate-500 tabular-nums">
                  / {wBeds.length} available
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['All', ...BED_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value as 'All' | WardType)}
            aria-label="Filter by ward"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-sky-500 focus:outline-none"
          >
            <option value="All">All Wards</option>
            {WARDS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bed or patient..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Beds Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filteredBeds.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600">No beds match your current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Bed No.</th>
                  <th className="px-4 py-3">Ward & Floor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Allocated Patient</th>
                  <th className="px-4 py-3">Admitted</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBeds.map((bed) => (
                  <tr key={bed.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {bed.bedNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">{bed.ward}</div>
                      <div className="text-xs text-slate-500">{bed.floor}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={bed.status}
                        variant={
                          bed.status === 'Available'
                            ? 'success'
                            : bed.status === 'Occupied'
                              ? 'info'
                              : 'warning'
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {bed.patientName ? (
                        <span className="font-medium text-slate-900">{bed.patientName}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {bed.admittedDate ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-[200px] truncate">
                      {bed.notes ?? '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {bed.status === 'Available' && (
                          <button
                            type="button"
                            onClick={() => openAllocateModal(bed)}
                            className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100 whitespace-nowrap"
                          >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Allocate</span>
                          </button>
                        )}
                        {bed.status === 'Occupied' && (
                          <button
                            type="button"
                            onClick={() => onDischargeBed(bed.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                          >
                            <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Release</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(bed)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          aria-label={`Edit bed ${bed.bedNumber}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBed(bed)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete bed ${bed.bedNumber}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Bed Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setEditingBed(null);
          resetAddForm();
          onCloseAddModal();
        }}
        title={editingBed ? `Edit Bed ${editingBed.bedNumber}` : 'Add New Bed'}
      >
        <form onSubmit={handleSaveBed} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Bed Number
              </label>
              <input
                type="text"
                required
                value={bedNumber}
                onChange={(e) => setBedNumber(e.target.value)}
                placeholder="e.g. GEN-107"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ward</label>
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value as WardType)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {WARDS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Floor</label>
              <input
                type="text"
                required
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder="e.g. 1st Floor"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BedStatus)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {BED_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional equipment or readiness notes"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingBed(null);
                resetAddForm();
                onCloseAddModal();
              }}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
            >
              {editingBed ? 'Save Changes' : 'Add Bed'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Allocate Bed Modal */}
      <Modal
        isOpen={allocatingBed !== null}
        onClose={() => setAllocatingBed(null)}
        title={`Allocate Bed ${allocatingBed?.bedNumber ?? ''}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleConfirmAllocate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Select Patient
            </label>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            >
              {unassignedPatients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patientCode} — {p.name} ({p.diagnosis})
                </option>
              ))}
              <option value="custom">Enter patient name manually</option>
            </select>
          </div>

          {selectedPatientId === 'custom' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Patient Name
              </label>
              <input
                type="text"
                required
                value={customPatientName}
                onChange={(e) => setCustomPatientName(e.target.value)}
                placeholder="Enter full name"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAllocatingBed(null)}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700"
            >
              Confirm Allocation
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingBed !== null}
        onClose={() => setDeletingBed(null)}
        onConfirm={() => {
          if (deletingBed) onDeleteBed(deletingBed.id);
        }}
        title="Delete Bed"
        message={`Are you sure you want to remove bed ${deletingBed?.bedNumber ?? ''}? If a patient is assigned, their bed assignment will be cleared.`}
      />
    </div>
  );
}
