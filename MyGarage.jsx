import { useState, useEffect, useCallback } from "react";

const DEFAULT_ITEMS = [
  { name: "Oil Change", interval: 5000, lastMileage: 0, notes: "" },
  { name: "Tire Rotation", interval: 7500, lastMileage: 0, notes: "" },
  { name: "Wheel Alignment", interval: 12000, lastMileage: 0, notes: "" },
  { name: "Cabin Air Filter", interval: 15000, lastMileage: 0, notes: "" },
  { name: "Engine Air Filter", interval: 20000, lastMileage: 0, notes: "" },
  { name: "Brake Fluid", interval: 25000, lastMileage: 0, notes: "" },
  { name: "Coolant Flush", interval: 30000, lastMileage: 0, notes: "" },
  { name: "Transmission Fluid", interval: 30000, lastMileage: 0, notes: "" },
  { name: "Spark Plugs", interval: 30000, lastMileage: 0, notes: "" },
  { name: "Battery Check", interval: 12000, lastMileage: 0, notes: "" },
  { name: "Wiper Blades", interval: 12000, lastMileage: 0, notes: "" },
  { name: "Tire Pressure Check", interval: 3000, lastMileage: 0, notes: "" },
];

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function createItem(overrides = {}) {
  return {
    id: genId(),
    name: "",
    interval: 5000,
    lastMileage: 0,
    notes: "",
    history: [],
    ...overrides,
  };
}

function createVehicle(overrides = {}) {
  return {
    id: genId(),
    nickname: "",
    year: "",
    make: "",
    model: "",
    odometer: 0,
    items: DEFAULT_ITEMS.map((d) => createItem(d)),
    ...overrides,
  };
}

function getStatus(item, odometer) {
  const nextDue = item.lastMileage + item.interval;
  const remaining = nextDue - odometer;
  if (remaining <= 0) return "overdue";
  if (remaining <= 500) return "soon";
  return "good";
}

function getProgress(item, odometer) {
  const nextDue = item.lastMileage + item.interval;
  const remaining = nextDue - odometer;
  const pct = Math.max(0, Math.min(100, ((item.interval - remaining) / item.interval) * 100));
  return pct;
}

function fmt(n) {
  return Number(n).toLocaleString();
}

function fmtCost(c) {
  if (!c && c !== 0) return "—";
  return `$${Number(c).toFixed(2)}`;
}

const STATUS_CONFIG = {
  overdue: { label: "Overdue", dot: "🔴", bg: "bg-red-500/20", border: "border-red-500/40", badge: "bg-red-500 text-white", bar: "bg-red-500", text: "text-red-400" },
  soon: { label: "Due Soon", dot: "🟡", bg: "bg-amber-500/20", border: "border-amber-500/40", badge: "bg-amber-500 text-white", bar: "bg-amber-400", text: "text-amber-400" },
  good: { label: "Good", dot: "🟢", bg: "bg-emerald-500/10", border: "border-emerald-500/30", badge: "bg-emerald-600 text-white", bar: "bg-emerald-500", text: "text-emerald-400" },
};

// ── Modal ──────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.75)" }}>
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 shadow-2xl" style={{ background: "#1a1f2e" }}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="text-lg font-semibold text-white" style={{ fontFamily: "'Syne', sans-serif" }}>{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none">✕</button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ── Input ──────────────────────────────────────────────────────────────────
function Input({ label, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</label>}
      <input
        {...props}
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      />
    </div>
  );
}

function Textarea({ label, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</label>}
      <textarea
        {...props}
        rows={2}
        className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
      />
    </div>
  );
}

function Btn({ children, variant = "primary", size = "sm", className = "", ...props }) {
  const base = "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all duration-150 cursor-pointer";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-sm" };
  const variants = {
    primary: "bg-indigo-600 hover:bg-indigo-500 text-white",
    secondary: "bg-white/10 hover:bg-white/15 text-white border border-white/10",
    danger: "bg-red-600/80 hover:bg-red-600 text-white",
    ghost: "text-gray-400 hover:text-white hover:bg-white/5",
  };
  return <button {...props} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>{children}</button>;
}

// ── Log Service Modal ──────────────────────────────────────────────────────
function LogServiceModal({ item, odometer, onConfirm, onClose }) {
  const [miles, setMiles] = useState(odometer);
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  return (
    <Modal title={`Log Service — ${item.name}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Input label="Service Mileage" type="number" value={miles} onChange={e => setMiles(Number(e.target.value))} />
        <Input label="Cost (optional)" type="number" placeholder="0.00" value={cost} onChange={e => setCost(e.target.value)} />
        <Textarea label="Note (optional)" placeholder="e.g. Used synthetic 5W-30" value={note} onChange={e => setNote(e.target.value)} />
        <div className="flex gap-2 pt-1">
          <Btn variant="secondary" className="flex-1" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => onConfirm({ miles: Number(miles), cost: cost !== "" ? Number(cost) : null, note, date: new Date().toLocaleDateString() })}>
            Confirm
          </Btn>
        </div>
      </div>
    </Modal>
  );
}

// ── Edit Item Modal ────────────────────────────────────────────────────────
function EditItemModal({ item, onSave, onClose }) {
  const [form, setForm] = useState({ name: item.name, interval: item.interval, lastMileage: item.lastMileage, notes: item.notes });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <Modal title={`Edit — ${item.name}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Input label="Item Name" value={form.name} onChange={e => set("name", e.target.value)} />
        <Input label="Interval (miles)" type="number" value={form.interval} onChange={e => set("interval", Number(e.target.value))} />
        <Input label="Last Serviced At (miles)" type="number" value={form.lastMileage} onChange={e => set("lastMileage", Number(e.target.value))} />
        <Textarea label="Notes" placeholder="Optional notes..." value={form.notes} onChange={e => set("notes", e.target.value)} />
        <div className="flex gap-2 pt-1">
          <Btn variant="secondary" className="flex-1" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => onSave(form)}>Save</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ── Add Custom Item Modal ──────────────────────────────────────────────────
function AddItemModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: "", interval: 5000, lastMileage: 0, notes: "" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <Modal title="Add Custom Item" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Input label="Item Name" placeholder="e.g. Transfer Case Fluid" value={form.name} onChange={e => set("name", e.target.value)} />
        <Input label="Interval (miles)" type="number" value={form.interval} onChange={e => set("interval", Number(e.target.value))} />
        <Input label="Last Serviced At (miles)" type="number" value={form.lastMileage} onChange={e => set("lastMileage", Number(e.target.value))} />
        <Textarea label="Notes" placeholder="Optional notes..." value={form.notes} onChange={e => set("notes", e.target.value)} />
        <div className="flex gap-2 pt-1">
          <Btn variant="secondary" className="flex-1" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" disabled={!form.name.trim()} onClick={() => { if (form.name.trim()) onAdd(form); }}>Add Item</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ── Vehicle Form Modal ─────────────────────────────────────────────────────
function VehicleFormModal({ initial, title, onSave, onClose }) {
  const [form, setForm] = useState(initial || { nickname: "", year: "", make: "", model: "" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const valid = form.nickname.trim() && form.make.trim() && form.model.trim();
  return (
    <Modal title={title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <Input label='Nickname (e.g. "My Truck")' placeholder="My Truck" value={form.nickname} onChange={e => set("nickname", e.target.value)} />
        <div className="grid grid-cols-3 gap-3">
          <Input label="Year" placeholder="2022" value={form.year} onChange={e => set("year", e.target.value)} />
          <Input label="Make" placeholder="Toyota" value={form.make} onChange={e => set("make", e.target.value)} />
          <Input label="Model" placeholder="Tacoma" value={form.model} onChange={e => set("model", e.target.value)} />
        </div>
        <div className="flex gap-2 pt-1">
          <Btn variant="secondary" className="flex-1" onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" disabled={!valid} onClick={() => { if (valid) onSave(form); }}>Save Vehicle</Btn>
        </div>
      </div>
    </Modal>
  );
}

// ── Maintenance Card ───────────────────────────────────────────────────────
function MaintenanceCard({ item, odometer, onLog, onEdit, onDelete, onDeleteHistoryEntry }) {
  const [showHistory, setShowHistory] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDeleteHistoryIdx, setConfirmDeleteHistoryIdx] = useState(null);

  const status = getStatus(item, odometer);
  const cfg = STATUS_CONFIG[status];
  const nextDue = item.lastMileage + item.interval;
  const remaining = nextDue - odometer;
  const progress = getProgress(item, odometer);
  const totalSpent = item.history.reduce((acc, h) => acc + (h.cost || 0), 0);

  return (
    <>
      <div className={`rounded-xl border p-6 transition-all duration-200 ${cfg.bg} ${cfg.border}`} style={{ backdropFilter: "blur(4px)" }}>
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-5">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-base font-semibold text-white truncate" style={{ fontFamily: "'Syne', sans-serif" }}>{item.name}</h4>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.badge}`}>{cfg.dot} {cfg.label}</span>
            </div>
            {item.notes && <p className="text-xs text-gray-400 mt-1 truncate">{item.notes}</p>}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 rounded-full bg-white/10 mb-5 overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${cfg.bar}`} style={{ width: `${progress}%` }} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5 text-center">
          <div className="bg-black/20 rounded-lg px-2 py-3">
            <div className="text-xs text-gray-400 mb-1">Last Service</div>
            <div className="text-sm font-semibold text-white">{fmt(item.lastMileage)} mi</div>
          </div>
          <div className="bg-black/20 rounded-lg px-2 py-3">
            <div className="text-xs text-gray-400 mb-1">Next Due</div>
            <div className="text-sm font-semibold text-white">{fmt(nextDue)} mi</div>
          </div>
          <div className="bg-black/20 rounded-lg px-2 py-3">
            <div className="text-xs text-gray-400 mb-1">Remaining</div>
            <div className={`text-sm font-bold ${cfg.text}`}>{remaining <= 0 ? `${fmt(Math.abs(remaining))} over` : `${fmt(remaining)} mi`}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-1.5">
          <Btn variant="primary" size="sm" onClick={() => setShowLogModal(true)}>✓ Log Service</Btn>
          <Btn variant="secondary" size="sm" onClick={() => setShowEditModal(true)}>✏️ Edit</Btn>
          <Btn variant="ghost" size="sm" onClick={() => setShowHistory(h => !h)}>
            📋 History {item.history.length > 0 && `(${item.history.length})`}
          </Btn>
          {confirmDelete ? (
            <>
              <Btn variant="danger" size="sm" onClick={() => onDelete()}>Confirm</Btn>
              <Btn variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>Cancel</Btn>
            </>
          ) : (
            <Btn variant="ghost" size="sm" className="ml-auto text-red-400 hover:text-red-300" onClick={() => setConfirmDelete(true)}>🗑</Btn>
          )}
        </div>

        {/* History panel */}
        {showHistory && (
          <div className="mt-3 pt-3 border-t border-white/10">
            {item.history.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-2">No service history yet.</p>
            ) : (
              <>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Service History</span>
                  <span className="text-xs text-gray-400">Total: <span className="text-white font-semibold">{fmtCost(totalSpent)}</span></span>
                </div>
                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                  {[...item.history].map((h, reversedI) => {
                    const realIdx = item.history.length - 1 - reversedI;
                    const isConfirming = confirmDeleteHistoryIdx === realIdx;
                    return (
                      <div key={realIdx} className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors ${isConfirming ? 'bg-red-900/30 border border-red-500/40' : 'bg-black/20'}`}>
                        <div className="mt-1 w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-xs text-white font-semibold">{fmt(h.miles)} mi</span>
                            <span className="text-xs text-gray-400">{h.date}</span>
                          </div>
                          {h.cost !== null && <div className="text-xs text-indigo-300">{fmtCost(h.cost)}</div>}
                          {h.note && <div className="text-xs text-gray-400 mt-0.5 truncate">{h.note}</div>}
                          {isConfirming && (
                            <div className="flex items-center gap-2 mt-2">
                              <span className="text-xs text-red-300">Delete this entry?</span>
                              <button
                                onClick={() => { onDeleteHistoryEntry(realIdx); setConfirmDeleteHistoryIdx(null); }}
                                className="text-xs font-semibold text-white bg-red-600 hover:bg-red-500 px-2 py-0.5 rounded transition-colors"
                              >Yes</button>
                              <button
                                onClick={() => setConfirmDeleteHistoryIdx(null)}
                                className="text-xs text-gray-400 hover:text-white transition-colors"
                              >Cancel</button>
                            </div>
                          )}
                        </div>
                        {!isConfirming && (
                          <button
                            onClick={() => setConfirmDeleteHistoryIdx(realIdx)}
                            title="Delete entry"
                            className="shrink-0 text-gray-600 hover:text-red-400 transition-colors text-sm leading-none mt-0.5"
                          >🗑</button>
                        )}
                      </div>
                    );
                  }).reverse()}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {showLogModal && (
        <LogServiceModal
          item={item}
          odometer={odometer}
          onConfirm={(entry) => { onLog(entry); setShowLogModal(false); }}
          onClose={() => setShowLogModal(false)}
        />
      )}
      {showEditModal && (
        <EditItemModal
          item={item}
          onSave={(form) => { onEdit(form); setShowEditModal(false); }}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </>
  );
}

// ── Vehicle Dashboard ──────────────────────────────────────────────────────
function VehicleDashboard({ vehicle, onUpdateVehicle }) {
  const [showAddItem, setShowAddItem] = useState(false);
  const [activeFilter, setActiveFilter] = useState(null);

  const allSorted = [...vehicle.items].sort((a, b) => {
    const order = { overdue: 0, soon: 1, good: 2 };
    return order[getStatus(a, vehicle.odometer)] - order[getStatus(b, vehicle.odometer)];
  });

  const sorted = allSorted.filter(item => {
    if (!activeFilter) return true;
    if (activeFilter === 'spent') return item.history.some(h => h.cost > 0);
    return getStatus(item, vehicle.odometer) === activeFilter;
  });

  const counts = vehicle.items.reduce((acc, item) => {
    acc[getStatus(item, vehicle.odometer)]++;
    return acc;
  }, { overdue: 0, soon: 0, good: 0 });

  const totalSpend = vehicle.items.reduce((acc, item) =>
    acc + item.history.reduce((a, h) => a + (h.cost || 0), 0), 0
  );

  function handleFilterClick(filter) {
    setActiveFilter(prev => prev === filter ? null : filter);
  }

  function updateItem(id, fn) {
    onUpdateVehicle({ ...vehicle, items: vehicle.items.map(it => it.id === id ? fn(it) : it) });
  }

  function handleLog(id, entry) {
    updateItem(id, it => ({
      ...it,
      lastMileage: entry.miles,
      history: [...it.history, entry],
    }));
  }

  function handleEdit(id, form) {
    updateItem(id, it => ({ ...it, ...form }));
  }

  function handleDelete(id) {
    onUpdateVehicle({ ...vehicle, items: vehicle.items.filter(it => it.id !== id) });
  }

  function handleDeleteHistoryEntry(itemId, entryIdx) {
    updateItem(itemId, it => ({
      ...it,
      history: it.history.filter((_, i) => i !== entryIdx),
      lastMileage: it.history.filter((_, i) => i !== entryIdx).length > 0
        ? Math.max(...it.history.filter((_, i) => i !== entryIdx).map(h => h.miles))
        : it.lastMileage,
    }));
  }

  function handleAdd(form) {
    const newItem = createItem(form);
    onUpdateVehicle({ ...vehicle, items: [...vehicle.items, newItem] });
    setShowAddItem(false);
  }

  function exportCSV() {
    const rows = [["Item", "Interval (mi)", "Last Service (mi)", "Next Due (mi)", "History Date", "History Miles", "History Cost", "History Note"]];
    vehicle.items.forEach(item => {
      if (item.history.length === 0) {
        rows.push([item.name, item.interval, item.lastMileage, item.lastMileage + item.interval, "", "", "", item.notes]);
      } else {
        item.history.forEach((h, i) => {
          rows.push([
            i === 0 ? item.name : "",
            i === 0 ? item.interval : "",
            i === 0 ? item.lastMileage : "",
            i === 0 ? item.lastMileage + item.interval : "",
            h.date, h.miles, h.cost ?? "", h.note || item.notes
          ]);
        });
      }
    });
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${vehicle.nickname.replace(/\s+/g, "_")}_maintenance.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Vehicle info + odometer */}
      <div className="rounded-2xl border border-white/10 p-7" style={{ background: "rgba(255,255,255,0.04)" }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-indigo-400 font-semibold uppercase tracking-widest mb-0.5">Vehicle</div>
            <div className="text-xl font-bold text-white" style={{ fontFamily: "'Syne', sans-serif" }}>{vehicle.nickname}</div>
            <div className="text-sm text-gray-400">{vehicle.year} {vehicle.make} {vehicle.model}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Current Odometer</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={vehicle.odometer}
                  onChange={e => onUpdateVehicle({ ...vehicle, odometer: Number(e.target.value) })}
                  className="w-36 rounded-lg border border-indigo-500/50 bg-indigo-500/10 px-3 py-2 text-lg font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center"
                />
                <span className="text-sm text-gray-400">mi</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary filter tiles */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { key: 'overdue', value: counts.overdue, label: 'Overdue', emoji: '🔴', border: 'border-red-500/40', bg: 'bg-red-500/10', activeBg: 'bg-red-500/30', activeRing: 'ring-2 ring-red-400', color: 'text-red-400' },
          { key: 'soon',    value: counts.soon,    label: 'Due Soon', emoji: '🟡', border: 'border-amber-500/40', bg: 'bg-amber-500/10', activeBg: 'bg-amber-500/30', activeRing: 'ring-2 ring-amber-400', color: 'text-amber-400' },
          { key: 'good',    value: counts.good,    label: 'Good',     emoji: '🟢', border: 'border-emerald-500/40', bg: 'bg-emerald-500/10', activeBg: 'bg-emerald-500/30', activeRing: 'ring-2 ring-emerald-400', color: 'text-emerald-400' },
          { key: 'spent',   value: `$${totalSpend.toFixed(0)}`, label: 'Total Spent', emoji: '💰', border: 'border-indigo-500/40', bg: 'bg-indigo-500/10', activeBg: 'bg-indigo-500/30', activeRing: 'ring-2 ring-indigo-400', color: 'text-indigo-300' },
        ].map(tile => {
          const isActive = activeFilter === tile.key;
          return (
            <button
              key={tile.key}
              onClick={() => handleFilterClick(tile.key)}
              className={`rounded-xl border ${tile.border} ${isActive ? tile.activeBg + ' ' + tile.activeRing : tile.bg} flex flex-col items-center justify-center transition-all duration-150 cursor-pointer hover:scale-[1.03] active:scale-[0.97]`}
              style={{ aspectRatio: '1 / 1', width: '100%' }}
            >
              <div className={`font-black ${tile.color} mb-2`} style={{ fontFamily: "'Syne', sans-serif", fontSize: 'clamp(1.4rem, 4vw, 2.5rem)' }}>{tile.value}</div>
              <div className="text-gray-400 font-medium leading-tight text-center px-1" style={{ fontSize: 'clamp(0.6rem, 1.8vw, 0.8rem)' }}>{tile.emoji} {tile.label}</div>
              {isActive && <div className="mt-2 text-xs text-white/50">tap to clear</div>}
            </button>
          );
        })}
      </div>

      {/* Active filter label */}
      {activeFilter && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">Filtering by:</span>
          <span className="text-sm font-semibold text-white capitalize px-3 py-1 rounded-full bg-white/10 border border-white/10">
            {activeFilter === 'spent' ? '💰 Total Spent' : activeFilter === 'overdue' ? '🔴 Overdue' : activeFilter === 'soon' ? '🟡 Due Soon' : '🟢 Good'}
          </span>
          <button onClick={() => setActiveFilter(null)} className="text-xs text-gray-500 hover:text-white ml-1">✕ Clear</button>
        </div>
      )}

      {/* Actions bar */}
      <div className="flex flex-wrap gap-2">
        <Btn variant="secondary" size="md" onClick={() => setShowAddItem(true)}>＋ Add Custom Item</Btn>
        <Btn variant="ghost" size="md" onClick={exportCSV}>⬇ Export CSV</Btn>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map(item => (
          <MaintenanceCard
            key={item.id}
            item={item}
            odometer={vehicle.odometer}
            onLog={(entry) => handleLog(item.id, entry)}
            onEdit={(form) => handleEdit(item.id, form)}
            onDelete={() => handleDelete(item.id)}
            onDeleteHistoryEntry={(entryIdx) => handleDeleteHistoryEntry(item.id, entryIdx)}
          />
        ))}
      </div>

      {showAddItem && <AddItemModal onAdd={handleAdd} onClose={() => setShowAddItem(false)} />}
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [vehicles, setVehicles] = useState(() => {
    try { return JSON.parse(localStorage.getItem("garage_vehicles")) || []; } catch { return []; }
  });
  const [activeId, setActiveId] = useState(() => {
    try { return localStorage.getItem("garage_activeId") || null; } catch { return null; }
  });
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [editVehicle, setEditVehicle] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    localStorage.setItem("garage_vehicles", JSON.stringify(vehicles));
  }, [vehicles]);
  useEffect(() => {
    if (activeId) localStorage.setItem("garage_activeId", activeId);
  }, [activeId]);

  const active = vehicles.find(v => v.id === activeId) || vehicles[0] || null;

  function addVehicle(form) {
    const v = createVehicle(form);
    setVehicles(vs => [...vs, v]);
    setActiveId(v.id);
    setShowAddVehicle(false);
  }

  function saveEditVehicle(form) {
    setVehicles(vs => vs.map(v => v.id === editVehicle.id ? { ...v, ...form } : v));
    setEditVehicle(null);
  }

  function deleteVehicle(id) {
    const remaining = vehicles.filter(v => v.id !== id);
    setVehicles(remaining);
    setActiveId(remaining[0]?.id || null);
    setConfirmDeleteId(null);
  }

  function updateVehicle(updated) {
    setVehicles(vs => vs.map(v => v.id === updated.id ? updated : v));
  }

  return (
    <>
      {/* Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background: #0d1117; font-family: 'DM Sans', sans-serif; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 4px; }
      `}</style>

      <div className="min-h-screen" style={{ background: "linear-gradient(160deg, #0d1117 0%, #0f172a 50%, #0d1117 100%)" }}>
        {/* Header */}
        <header style={{ background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="max-w-6xl mx-auto px-4 py-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-xl shadow-lg">🚗</div>
                <div>
                  <h1 className="text-xl font-black text-white leading-none" style={{ fontFamily: "'Syne', sans-serif", letterSpacing: "-0.5px" }}>My Garage</h1>
                  <p className="text-xs text-indigo-300/70 mt-0.5">Vehicle Maintenance Tracker</p>
                </div>
              </div>

              {vehicles.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Vehicle tabs */}
                  <div className="flex gap-1 flex-wrap">
                    {vehicles.map(v => (
                      <button
                        key={v.id}
                        onClick={() => setActiveId(v.id)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-150 ${active?.id === v.id ? "bg-indigo-600 text-white" : "bg-white/10 text-gray-300 hover:bg-white/15"}`}
                        style={{ fontFamily: "'Syne', sans-serif" }}
                      >
                        {v.nickname}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <Btn variant="ghost" size="sm" title="Edit vehicle" onClick={() => setEditVehicle(active)}>✏️</Btn>
                    <Btn variant="ghost" size="sm" title="Delete vehicle" className="text-red-400" onClick={() => setConfirmDeleteId(active?.id)}>🗑</Btn>
                    <Btn variant="secondary" size="sm" onClick={() => setShowAddVehicle(true)}>＋ Add Vehicle</Btn>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Body */}
        <main className="max-w-6xl mx-auto px-4 py-8">
          {vehicles.length === 0 ? (
            // Onboarding
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6">
              <div className="text-7xl">🏎️</div>
              <div>
                <h2 className="text-3xl font-black text-white mb-2" style={{ fontFamily: "'Syne', sans-serif" }}>Welcome to My Garage</h2>
                <p className="text-gray-400 max-w-md">Track maintenance for all your vehicles in one place. Add your first vehicle to get started.</p>
              </div>
              <Btn variant="primary" size="lg" onClick={() => setShowAddVehicle(true)}>＋ Add Your First Vehicle</Btn>
            </div>
          ) : active ? (
            <VehicleDashboard key={active.id} vehicle={active} onUpdateVehicle={updateVehicle} />
          ) : null}
        </main>
      </div>

      {showAddVehicle && (
        <VehicleFormModal title="Add Vehicle" onSave={addVehicle} onClose={() => setShowAddVehicle(false)} />
      )}
      {editVehicle && (
        <VehicleFormModal title="Edit Vehicle" initial={editVehicle} onSave={saveEditVehicle} onClose={() => setEditVehicle(null)} />
      )}
      {confirmDeleteId && (
        <Modal title="Delete Vehicle?" onClose={() => setConfirmDeleteId(null)}>
          <p className="text-sm text-gray-300 mb-5">This will permanently delete the vehicle and all its maintenance history. This cannot be undone.</p>
          <div className="flex gap-2">
            <Btn variant="secondary" className="flex-1" onClick={() => setConfirmDeleteId(null)}>Cancel</Btn>
            <Btn variant="danger" className="flex-1" onClick={() => deleteVehicle(confirmDeleteId)}>Delete Vehicle</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}
