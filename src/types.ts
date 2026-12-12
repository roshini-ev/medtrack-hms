export type NavSection = 'dashboard' | 'beds' | 'staff' | 'inventory' | 'patients';

export type WardType = 'General Ward' | 'ICU' | 'Emergency' | 'Pediatrics';
export type BedStatus = 'Available' | 'Occupied' | 'Maintenance';

export interface Bed {
  id: string;
  bedNumber: string;
  ward: WardType;
  floor: string;
  status: BedStatus;
  patientId?: string;
  patientName?: string;
  admittedDate?: string;
  notes?: string;
}

export type StaffRole = 'Doctor' | 'Nurse';
export type ShiftType = 'Morning (08:00 - 16:00)' | 'Evening (16:00 - 00:00)' | 'Night (00:00 - 08:00)';
export type StaffStatus = 'On Duty' | 'Off Shift' | 'On Leave';

export interface StaffMember {
  id: string;
  staffCode: string;
  name: string;
  role: StaffRole;
  department: string;
  specialization: string;
  shift: ShiftType;
  phone: string;
  status: StaffStatus;
}

export type InventoryCategory = 'Medical Equipment' | 'Medicine';

export interface InventoryItem {
  id: string;
  itemCode: string;
  name: string;
  category: InventoryCategory;
  department: string;
  quantity: number;
  unit: string;
  reorderLevel: number;
  lastUpdated: string;
}

export type PatientStatus = 'Admitted' | 'Under Observation' | 'Discharged';
export type Gender = 'Male' | 'Female' | 'Other';

export interface Patient {
  id: string;
  patientCode: string;
  name: string;
  age: number;
  gender: Gender;
  bloodGroup: string;
  contact: string;
  diagnosis: string;
  assignedDoctorId: string;
  assignedBedId?: string;
  admissionDate: string;
  status: PatientStatus;
}
