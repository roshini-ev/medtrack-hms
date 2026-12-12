import { Menu, Plus } from 'lucide-react';
import { NavSection } from '../types';

interface HeaderProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Hospital Overview',
  beds: 'Bed Allocation & Availability',
  staff: 'Doctors & Nurses Directory',
  inventory: 'Medical Equipment & Medicine Stock',
  patients: 'Patient Records',
};

export function Header({
  activeSection,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
}: HeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap">MedTrack</span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>
      </div>

      {onPrimaryAction && primaryActionLabel && (
        <button
          type="button"
          onClick={onPrimaryAction}
          className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-sky-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{primaryActionLabel}</span>
        </button>
      )}
    </header>
  );
}
