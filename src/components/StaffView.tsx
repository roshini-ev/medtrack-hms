import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { ShiftType, StaffMember, StaffRole, StaffStatus } from '../types';
import { StatusText } from './StatusText';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface StaffViewProps {
  staff: StaffMember[];
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: string) => void;
}

const ROLES: StaffRole[] = ['Doctor', 'Nurse'];
const SHIFTS: ShiftType[] = [
  'Morning (08:00 - 16:00)',
  'Evening (16:00 - 00:00)',
  'Night (00:00 - 08:00)',
];
const STATUSES: StaffStatus[] = ['On Duty', 'Off Shift', 'On Leave'];

export function StaffView({
  staff,
  isAddModalOpen,
  onCloseAddModal,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}: StaffViewProps) {
  const [roleFilter, setRoleFilter] = useState<'All' | StaffRole>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StaffStatus>('All');
  const [search, setSearch] = useState('');

  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<StaffMember | null>(null);

  // Form fields
  const [staffCode, setStaffCode] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<StaffRole>('Doctor');
  const [department, setDepartment] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [shift, setShift] = useState<ShiftType>(SHIFTS[0]);
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<StaffStatus>('On Duty');

  const filteredStaff = useMemo(() => {
    return staff.filter((m) => {
      if (roleFilter !== 'All' && m.role !== roleFilter) return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !m.name.toLowerCase().includes(q) &&
          !m.staffCode.toLowerCase().includes(q) &&
          !m.department.toLowerCase().includes(q) &&
          !m.specialization.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [staff, roleFilter, statusFilter, search]);

  const resetForm = () => {
    setStaffCode('');
    setName('');
    setRole('Doctor');
    setDepartment('');
    setSpecialization('');
    setShift(SHIFTS[0]);
    setPhone('');
    setStatus('On Duty');
  };

  const openEdit = (member: StaffMember) => {
    setEditingMember(member);
    setStaffCode(member.staffCode);
    setName(member.name);
    setRole(member.role);
    setDepartment(member.department);
    setSpecialization(member.specialization);
    setShift(member.shift);
    setPhone(member.phone);
    setStatus(member.status);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !department.trim()) return;

    const defaultPrefix = role === 'Doctor' ? 'DOC' : 'NUR';
    const nextCode =
      staffCode.trim().toUpperCase() ||
      `${defaultPrefix}-${100 + staff.length + 1}`;

    if (editingMember) {
      onUpdateStaff({
        ...editingMember,
        staffCode: nextCode,
        name: name.trim(),
        role,
        department: department.trim(),
        specialization: specialization.trim() || role,
        shift,
        phone: phone.trim() || '—',
        status,
      });
      setEditingMember(null);
    } else {
      onAddStaff({
        staffCode: nextCode,
        name: name.trim(),
        role,
        department: department.trim(),
        specialization: specialization.trim() || role,
        shift,
        phone: phone.trim() || '—',
        status,
      });
      resetForm();
      onCloseAddModal();
    }
  };

  const isModalOpen = isAddModalOpen || editingMember !== null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
          {(['All', 'Doctor', 'Nurse'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                roleFilter === r
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === 'All' ? 'All Staff' : `${r}s`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | StaffStatus)}
            aria-label="Filter by duty status"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-sky-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-60">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, department..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filteredStaff.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-600">
            No doctors or nurses match your search criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Staff ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Shift</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStaff.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {member.staffCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{member.name}</div>
                      <div className="text-xs text-slate-500">{member.specialization}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{member.role}</td>
                    <td className="px-4 py-3 text-slate-700">{member.department}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {member.shift}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {member.phone}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText
                        label={member.status}
                        variant={
                          member.status === 'On Duty'
                            ? 'success'
                            : member.status === 'Off Shift'
                              ? 'neutral'
                              : 'warning'
                        }
                      />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(member)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          aria-label={`Edit ${member.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingMember(member)}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${member.name}`}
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

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setEditingMember(null);
          resetForm();
          onCloseAddModal();
        }}
        title={editingMember ? `Edit ${editingMember.name}` : 'Add Doctor or Nurse'}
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
                placeholder="e.g. Dr. Kavya Nair"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Staff Code</label>
              <input
                type="text"
                value={staffCode}
                onChange={(e) => setStaffCode(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Cardiology"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Specialization
              </label>
              <input
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="e.g. Senior Resident"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 98401-22199"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shift</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as ShiftType)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duty Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StaffStatus)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {STATUSES.map((st) => (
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
                setEditingMember(null);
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
              {editingMember ? 'Save Changes' : 'Add Staff Member'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingMember !== null}
        onClose={() => setDeletingMember(null)}
        onConfirm={() => {
          if (deletingMember) onDeleteStaff(deletingMember.id);
        }}
        title="Remove Staff Member"
        message={`Remove ${deletingMember?.name ?? ''} (${deletingMember?.staffCode ?? ''}) from the staff directory?`}
      />
    </div>
  );
}
