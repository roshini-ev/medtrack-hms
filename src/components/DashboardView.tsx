import { ArrowRight } from 'lucide-react';
import { Bed, InventoryItem, NavSection, Patient, StaffMember, WardType } from '../types';
import { StatusText } from './StatusText';

interface DashboardViewProps {
  beds: Bed[];
  staff: StaffMember[];
  inventory: InventoryItem[];
  patients: Patient[];
  onNavigate: (section: NavSection) => void;
}

const WARDS: WardType[] = ['General Ward', 'ICU', 'Emergency', 'Pediatrics'];

export function DashboardView({
  beds,
  staff,
  inventory,
  patients,
  onNavigate,
}: DashboardViewProps) {
  const totalBeds = beds.length;
  const availableBeds = beds.filter((b) => b.status === 'Available').length;
  const occupiedBeds = beds.filter((b) => b.status === 'Occupied').length;
  const maintenanceBeds = beds.filter((b) => b.status === 'Maintenance').length;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const doctors = staff.filter((s) => s.role === 'Doctor');
  const activeDoctors = doctors.filter((d) => d.status === 'On Duty').length;
  const nurses = staff.filter((s) => s.role === 'Nurse');
  const activeNurses = nurses.filter((n) => n.status === 'On Duty').length;

  const lowStockItems = inventory.filter((item) => item.quantity <= item.reorderLevel);
  const recentPatients = [...patients]
    .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
    .slice(0, 5);

  const getDoctorName = (doctorId: string) => {
    return staff.find((s) => s.id === doctorId)?.name ?? 'Unassigned';
  };

  const getBedNumber = (bedId?: string) => {
    if (!bedId) return '—';
    return beds.find((b) => b.id === bedId)?.bedNumber ?? '—';
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Beds</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{totalBeds}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {WARDS.length} wards · {maintenanceBeds} in maintenance
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Available Beds</p>
          <p className="mt-2 text-2xl font-bold text-sky-600 tabular-nums">{availableBeds}</p>
          <p className="mt-1 text-xs text-slate-500">Ready for patient allocation</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Occupied Beds</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{occupiedBeds}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {occupancyRate}% overall occupancy
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Doctors</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{doctors.length}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {activeDoctors} on duty · {activeNurses}/{nurses.length} nurses active
          </p>
        </div>
      </div>

      {/* Ward Capacity Breakdown */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Ward Bed Capacity</h2>
          <button
            type="button"
            onClick={() => onNavigate('beds')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap"
          >
            <span>Manage beds</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5">Ward</th>
                <th className="px-4 py-2.5 text-right">Total</th>
                <th className="px-4 py-2.5 text-right">Occupied</th>
                <th className="px-4 py-2.5 text-right">Available</th>
                <th className="px-4 py-2.5 text-right">Maintenance</th>
                <th className="px-5 py-2.5 w-48">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {WARDS.map((ward) => {
                const wardBeds = beds.filter((b) => b.ward === ward);
                const total = wardBeds.length;
                const occ = wardBeds.filter((b) => b.status === 'Occupied').length;
                const avail = wardBeds.filter((b) => b.status === 'Available').length;
                const maint = wardBeds.filter((b) => b.status === 'Maintenance').length;
                const pct = total > 0 ? Math.round((occ / total) * 100) : 0;

                return (
                  <tr key={ward} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-900">{ward}</td>
                    <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{total}</td>
                    <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{occ}</td>
                    <td className="px-4 py-3 text-right font-medium text-sky-700 tabular-nums">
                      {avail}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500 tabular-nums">{maint}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full bg-sky-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs text-slate-600 tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Overview Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Patient Records */}
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Recent Patient Records</h2>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap"
            >
              <span>All patients</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {recentPatients.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              No patient records found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-5 py-2.5">Patient</th>
                    <th className="px-4 py-2.5">Bed</th>
                    <th className="px-4 py-2.5">Doctor</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {recentPatients.map((patient) => (
                    <tr key={patient.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{patient.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{patient.patientCode}</span> · {patient.diagnosis}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {getBedNumber(patient.assignedBedId)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {getDoctorName(patient.assignedDoctorId)}
                      </td>
                      <td className="px-5 py-3">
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Equipment & Medicine Alerts */}
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Low Stock Alerts ({lowStockItems.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 whitespace-nowrap"
            >
              <span>Manage stock</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-slate-500">
              All equipment and medicines are adequately stocked.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-5 py-2.5">Item</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5 text-right">Stock</th>
                    <th className="px-5 py-2.5">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {lowStockItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono">{item.itemCode}</span> · {item.department}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.category}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="px-5 py-3">
                        <StatusText
                          label={item.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                          variant={item.quantity === 0 ? 'danger' : 'warning'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
