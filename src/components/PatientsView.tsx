import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { Bed, Gender, Patient, PatientStatus, StaffMember } from '../types';
import { StatusText } from './StatusText';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface PatientsViewProps {
  patients: Patient[];
  beds: Bed[];
  staff: StaffMember[];
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onAddPatient: (patient: Omit<Patient, 'id'>) => void;
  onUpdatePatient: (patient: Patient) => void;
  onDeletePatient: (id: string) => void;
}

const PATIENT_STATUSES: PatientStatus[] = ['Admitted', 'Under Observation', 'Discharged'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function PatientsView({
  patients,
  beds,
  staff,
  isAddModalOpen,
  onCloseAddModal,
  onAddPatient,
  onUpdatePatient,
  onDeletePatient,
}: PatientsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | PatientStatus>('All');
  const [search, setSearch] = useState('');

  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);

  const doctors = useMemo(() => staff.filter((s) => s.role === 'Doctor'), [staff]);

  // Form fields
  const [patientCode, setPatientCode] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('30');
  const [gender, setGender] = useState<Gender>('Male');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [contact, setContact] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [assignedDoctorId, setAssignedDoctorId] = useState(doctors[0]?.id ?? '');
  const [assignedBedId, setAssignedBedId] = useState('');
  const [admissionDate, setAdmissionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<PatientStatus>('Admitted');

  const filteredPatients = useMemo(() => {
    return patients.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.patientCode.toLowerCase().includes(q) &&
          !p.diagnosis.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [patients, statusFilter, search]);

  const selectableBeds = useMemo(() => {
    return beds.filter(
      (b) => b.status === 'Available' || (editingPatient && b.id === editingPatient.assignedBedId)
    );
  }, [beds, editingPatient]);

  const getDoctorName = (id: string) =>
    staff.find((s) => s.id === id)?.name ?? 'Unassigned';

  const getBedLabel = (bedId?: string) => {
    if (!bedId) return '—';
    const bed = beds.find((b) => b.id === bedId);
    return bed ? `${bed.bedNumber} (${bed.ward})` : '—';
  };

  const resetForm = () => {
    setPatientCode('');
    setName('');
    setAge('30');
    setGender('Male');
    setBloodGroup('O+');
    setContact('');
    setDiagnosis('');
    setAssignedDoctorId(doctors[0]?.id ?? '');
    setAssignedBedId('');
    setAdmissionDate(new Date().toISOString().split('T')[0]);
    setStatus('Admitted');
  };

  const openEdit = (p: Patient) => {
    setEditingPatient(p);
    setPatientCode(p.patientCode);
    setName(p.name);
    setAge(String(p.age));
    setGender(p.gender);
    setBloodGroup(p.bloodGroup);
    setContact(p.contact);
    setDiagnosis(p.diagnosis);
    setAssignedDoctorId(p.assignedDoctorId);
    setAssignedBedId(p.assignedBedId ?? '');
    setAdmissionDate(p.admissionDate);
    setStatus(p.status);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !diagnosis.trim()) return;

    const nextCode =
      patientCode.trim().toUpperCase() || `PAT-${1001 + patients.length}`;
    const finalBedId = status === 'Discharged' ? undefined : assignedBedId || undefined;

    if (editingPatient) {
      onUpdatePatient({
        ...editingPatient,
        patientCode: nextCode,
        name: name.trim(),
        age: Math.max(0, Number(age) || 0),
        gender,
        bloodGroup,
        contact: contact.trim() || '—',
        diagnosis: diagnosis.trim(),
        assignedDoctorId,
        assignedBedId: finalBedId,
        admissionDate,
        status,
      });
      setEditingPatient(null);
    } else {
      onAddPatient({
        patientCode: nextCode,
        name: name.trim(),
        age: Math.max(0, Number(age) || 0),
        gender,
        bloodGroup,
        contact: contact.trim() || '—',
        diagnosis: diagnosis.trim(),
        assignedDoctorId,
        assignedBedId: finalBedId,
        admissionDate,
        status,
      });
      resetForm();
      onCloseAddModal();
    }
  };

  const isModalOpen = isAddModalOpen || editingPatient !== null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
          {(['All', ...PATIENT_STATUSES] as const).map((st) => (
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

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient, ID, diagnosis..."
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Patient Records Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filteredPatients.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-600">
            No patient records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Patient ID</th>
                  <th className="px-4 py-3">Patient Details</th>
                  <th className="px-4 py-3">Diagnosis</th>
                  <th className="px-4 py-3">Assigned Doctor</th>
                  <th className="px-4 py-3">Bed</th>
                  <th className="px-4 py-3">Admitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredPatients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {patient.patientCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{patient.name}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {patient.age} yrs · {patient.gender} · {patient.bloodGroup}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{patient.diagnosis}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {getDoctorName(patient.assignedDoctorId)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {getBedLabel(patient.assignedBedId)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {patient.admissionDate}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={patient.status}
                        variant={
                          patient.status === 'Admitted'
                            ? 'info'
                            : patient.status === 'Under Observation'
                              ? 'warning'
                              : 'neutral'
                        }
                      />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(patient)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          aria-label={`Edit ${patient.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPatient(patient)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${patient.name}`}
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

      {/* Add / Edit Patient Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setEditingPatient(null);
          resetForm();
          onCloseAddModal();
        }}
        title={editingPatient ? `Edit Patient ${editingPatient.patientCode}` : 'Add Patient Record'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Verma"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Patient Code</label>
              <input
                type="text"
                value={patientCode}
                onChange={(e) => setPatientCode(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Age</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Blood Group</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact</label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="97890-00000"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Diagnosis</label>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Viral Fever"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Doctor
              </label>
              <select
                value={assignedDoctorId}
                onChange={(e) => setAssignedDoctorId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} ({doc.department})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assign Bed
              </label>
              <select
                value={status === 'Discharged' ? '' : assignedBedId}
                disabled={status === 'Discharged'}
                onChange={(e) => setAssignedBedId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none disabled:bg-slate-100"
              >
                <option value="">No bed assigned</option>
                {selectableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bedNumber} — {b.ward}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Admission Date
              </label>
              <input
                type="date"
                required
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PatientStatus)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {PATIENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingPatient(null);
                resetForm();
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
              {editingPatient ? 'Save Changes' : 'Add Patient'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingPatient !== null}
        onClose={() => setDeletingPatient(null)}
        onConfirm={() => {
          if (deletingPatient) onDeletePatient(deletingPatient.id);
        }}
        title="Delete Patient Record"
        message={`Delete dummy record for ${deletingPatient?.name ?? ''} (${deletingPatient?.patientCode ?? ''})? Any assigned bed will be marked Available.`}
      />
    </div>
  );
}
