import React, { useMemo, useState } from 'react';
import { Minus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { InventoryCategory, InventoryItem } from '../types';
import { StatusText } from './StatusText';
import { Modal } from './Modal';
import { ConfirmDialog } from './ConfirmDialog';

interface InventoryViewProps {
  inventory: InventoryItem[];
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  onAddItem: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onAdjustQuantity: (id: string, delta: number) => void;
}

const CATEGORIES: InventoryCategory[] = ['Medical Equipment', 'Medicine'];

export function InventoryView({
  inventory,
  isAddModalOpen,
  onCloseAddModal,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAdjustQuantity,
}: InventoryViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | InventoryCategory>('All');
  const [stockFilter, setStockFilter] = useState<'All' | 'In Stock' | 'Low Stock' | 'Out of Stock'>(
    'All'
  );
  const [search, setSearch] = useState('');

  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);

  // Form fields
  const [itemCode, setItemCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('Medical Equipment');
  const [department, setDepartment] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [unit, setUnit] = useState('units');
  const [reorderLevel, setReorderLevel] = useState('5');

  const getStockState = (item: InventoryItem) => {
    if (item.quantity === 0) return 'Out of Stock';
    if (item.quantity <= item.reorderLevel) return 'Low Stock';
    return 'In Stock';
  };

  const filteredItems = useMemo(() => {
    return inventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      const state = getStockState(item);
      if (stockFilter !== 'All' && state !== stockFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.itemCode.toLowerCase().includes(q) &&
          !item.department.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [inventory, categoryFilter, stockFilter, search]);

  const resetForm = () => {
    setItemCode('');
    setName('');
    setCategory('Medical Equipment');
    setDepartment('');
    setQuantity('0');
    setUnit('units');
    setReorderLevel('5');
  };

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setItemCode(item.itemCode);
    setName(item.name);
    setCategory(item.category);
    setDepartment(item.department);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setReorderLevel(String(item.reorderLevel));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const qty = Math.max(0, Number(quantity) || 0);
    const reorder = Math.max(0, Number(reorderLevel) || 0);
    const prefix = category === 'Medical Equipment' ? 'EQ' : 'MED';
    const nextCode =
      itemCode.trim().toUpperCase() || `${prefix}-${100 + inventory.length + 1}`;
    const today = new Date().toISOString().split('T')[0];

    if (editingItem) {
      onUpdateItem({
        ...editingItem,
        itemCode: nextCode,
        name: name.trim(),
        category,
        department: department.trim() || 'Central Store',
        quantity: qty,
        unit: unit.trim() || 'units',
        reorderLevel: reorder,
        lastUpdated: today,
      });
      setEditingItem(null);
    } else {
      onAddItem({
        itemCode: nextCode,
        name: name.trim(),
        category,
        department: department.trim() || 'Central Store',
        quantity: qty,
        unit: unit.trim() || 'units',
        reorderLevel: reorder,
        lastUpdated: today,
      });
      resetForm();
      onCloseAddModal();
    }
  };

  const isModalOpen = isAddModalOpen || editingItem !== null;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'All' ? 'All Stock' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(
                e.target.value as 'All' | 'In Stock' | 'Low Stock' | 'Out of Stock'
              )
            }
            aria-label="Filter by stock state"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-sky-500 focus:outline-none"
          >
            <option value="All">All Stock Levels</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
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
              placeholder="Search item, code, store..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-600">
            No inventory items match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Code</th>
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-right">Reorder At</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const state = getStockState(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                        {item.itemCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.category}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.department}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onAdjustQuantity(item.id, -1)}
                            disabled={item.quantity === 0}
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                            aria-label={`Decrease ${item.name} stock`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[68px] text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAdjustQuantity(item.id, 1)}
                            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                            aria-label={`Increase ${item.name} stock`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {item.reorderLevel}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText
                          label={state}
                          variant={
                            state === 'In Stock'
                              ? 'success'
                              : state === 'Low Stock'
                                ? 'warning'
                                : 'danger'
                          }
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {item.lastUpdated}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setEditingItem(null);
          resetForm();
          onCloseAddModal();
        }}
        title={editingItem ? `Edit ${editingItem.name}` : 'Add Equipment or Medicine'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Item Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pulse Oximeter or Ceftriaxone 1g"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Item Code</label>
              <input
                type="text"
                value={itemCode}
                onChange={(e) => setItemCode(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department / Store
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Pharmacy or ICU"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit Label</label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. units, strips, vials"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Current Quantity
              </label>
              <input
                type="number"
                min={0}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reorder Threshold
              </label>
              <input
                type="number"
                min={0}
                required
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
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
              {editingItem ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingItem !== null}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) onDeleteItem(deletingItem.id);
        }}
        title="Delete Inventory Item"
        message={`Remove ${deletingItem?.name ?? ''} (${deletingItem?.itemCode ?? ''}) from inventory tracking?`}
      />
    </div>
  );
}
