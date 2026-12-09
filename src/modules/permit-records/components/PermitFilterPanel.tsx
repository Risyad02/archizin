import type { PermitType } from "../../permit-types/types";
import type { PermitStatus } from "../../permit-status/types";
import type { ListFilters } from "../listFilters";

interface PermitFilterPanelProps {
  permitTypes: PermitType[];
  statuses: PermitStatus[];
  permitTypeFilter: number | "all";
  statusFilter: number | "all" | "none";
  tahunFilter: string;
  tanggalTerbitFrom: string;
  tanggalTerbitTo: string;
  tanggalBerakhirFrom: string;
  tanggalBerakhirTo: string;
  noDateFilter: ListFilters["noDate"];
  activeFilterCount: number;
  onPermitTypeChange: (val: number | "all") => void;
  onStatusChange: (val: number | "all" | "none") => void;
  onTahunChange: (val: string) => void;
  onTerbitFromChange: (val: string) => void;
  onTerbitToChange: (val: string) => void;
  onBerakhirFromChange: (val: string) => void;
  onBerakhirToChange: (val: string) => void;
  onNoDateChange: (val: ListFilters["noDate"]) => void;
  onReset: () => void;
}

export function PermitFilterPanel({
  permitTypes,
  statuses,
  permitTypeFilter,
  statusFilter,
  tahunFilter,
  tanggalTerbitFrom,
  tanggalTerbitTo,
  tanggalBerakhirFrom,
  tanggalBerakhirTo,
  noDateFilter,
  activeFilterCount,
  onPermitTypeChange,
  onStatusChange,
  onTahunChange,
  onTerbitFromChange,
  onTerbitToChange,
  onBerakhirFromChange,
  onBerakhirToChange,
  onNoDateChange,
  onReset,
}: PermitFilterPanelProps) {
  return (
    <div id="filter-panel" className="item-row mb-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="filterPermitType" className="field-label">
            Jenis Izin
          </label>
          <select
            id="filterPermitType"
            className="field-input w-full"
            value={permitTypeFilter}
            onChange={(e) =>
              onPermitTypeChange(e.target.value === "all" ? "all" : Number(e.target.value))
            }
          >
            <option value="all">Semua Jenis Izin</option>
            {permitTypes
              .filter((pt) => pt.is_active || pt.id === permitTypeFilter)
              .map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.is_active ? pt.name : `${pt.name} (nonaktif)`}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="filterStatus" className="field-label">
            Status
          </label>
          <select
            id="filterStatus"
            className="field-input w-full"
            value={statusFilter}
            onChange={(e) => {
              const value = e.target.value;
              onStatusChange(value === "all" || value === "none" ? value : Number(value));
            }}
          >
            <option value="all">Semua Status</option>
            <option value="none">Tanpa status</option>
            {statuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filterTahun" className="field-label">
            Tahun
          </label>
          <input
            id="filterTahun"
            type="number"
            className="field-input w-full"
            placeholder="mis. 2026"
            value={tahunFilter}
            onChange={(e) => onTahunChange(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filterTerbitFrom" className="field-label">
            Terbit Dari
          </label>
          <input
            id="filterTerbitFrom"
            type="date"
            className="field-input w-full"
            value={tanggalTerbitFrom}
            onChange={(e) => onTerbitFromChange(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filterTerbitTo" className="field-label">
            Terbit Sampai
          </label>
          <input
            id="filterTerbitTo"
            type="date"
            className="field-input w-full"
            value={tanggalTerbitTo}
            onChange={(e) => onTerbitToChange(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filterBerakhirFrom" className="field-label">
            Berakhir Dari
          </label>
          <input
            id="filterBerakhirFrom"
            type="date"
            className="field-input w-full"
            value={tanggalBerakhirFrom}
            onChange={(e) => onBerakhirFromChange(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filterBerakhirTo" className="field-label">
            Berakhir Sampai
          </label>
          <input
            id="filterBerakhirTo"
            type="date"
            className="field-input w-full"
            value={tanggalBerakhirTo}
            onChange={(e) => onBerakhirToChange(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filterNoDate" className="field-label">
            Kelengkapan Tanggal
          </label>
          <select
            id="filterNoDate"
            className="field-input w-full"
            value={noDateFilter}
            onChange={(e) => {
              const value = e.target.value;
              onNoDateChange(value === "terbit" || value === "berakhir" ? value : "");
            }}
          >
            <option value="">Semua</option>
            <option value="terbit">Tanpa tanggal terbit</option>
            <option value="berakhir">Tanpa tanggal berakhir</option>
          </select>
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button type="button" className="btn-text mt-3 text-sm" onClick={onReset}>
          Reset Filter
        </button>
      )}
    </div>
  );
}
