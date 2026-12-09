// src/modules/permit-records/pages/PermitRecordsPage.tsx
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { confirm } from "@tauri-apps/plugin-dialog";
import { getPermitRecordsPage, deletePermitRecord } from "../service";
import { getAllPermitTypes } from "../../permit-types/service";
import { getStatusOptions } from "../../permit-status/service";
import { getActiveStatusRules } from "../../permit-status/service";
import { useAuthStore } from "../../../store/authStore";
import { can } from "../../../lib/permissions";
import { useDebouncedValue } from "../../../lib/useDebouncedValue";
import { Pagination } from "../../../components/Pagination";
import {
  PAGE_SIZE_OPTIONS,
  PAGE_SIZE_DEFAULT,
  getDefaultSortDirection,
  type PermitRecordSortBy,
  type SortDirection,
  type PermitRecordQuery,
} from "../searchQuery";
import { parseListFilters, countActiveFilters, type ListFilters } from "../listFilters";
import { ExportActions } from "../../exports/components/ExportActions";
import { exportPermitRecords } from "../../exports/service";
import { PermitFilterPanel } from "../components/PermitFilterPanel";
import { PermitRecordsTable } from "../components/PermitRecordsTable";
import type { PermitRecord } from "../types";

const SORT_OPTIONS: { value: PermitRecordSortBy; label: string }[] = [
  { value: "created_at", label: "Terbaru Dibuat" },
  { value: "tanggal_berakhir", label: "Tanggal Berakhir" },
  { value: "nomor_izin", label: "Nomor Izin" },
  { value: "nama_pemohon", label: "Nama Pemohon" },
  { value: "tahun", label: "Tahun" },
];

/**
 * Pembungkus: membaca filter awal dari URL (mis. tautan dari Rekap atau Dashboard:
 * #/permit-records?jenis=3&tahun=2026). Filter yang diubah user di dalam halaman TIDAK
 * ditulis balik ke URL. Pola key-remount (CLAUDE.md §13 Fase 4): tiap URL baru me-mount
 * ulang bagian dalam dengan state awal yang baru, jadi tidak butuh useEffect.
 */
export function PermitRecordsPage() {
  const [searchParams] = useSearchParams();
  const initial = useMemo(() => parseListFilters(searchParams), [searchParams]);
  return <PermitRecordsInner key={searchParams.toString()} initial={initial} />;
}

function PermitRecordsInner({ initial }: { initial: ListFilters }) {
  const currentUser = useAuthStore((s) => s.currentUser);

  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, 300);

  const [filterOpen, setFilterOpen] = useState(countActiveFilters(initial) > 0);
  const [permitTypeFilter, setPermitTypeFilter] = useState<number | "all">(initial.permitTypeId);
  const [statusFilter, setStatusFilter] = useState<number | "all" | "none">(initial.statusId);
  const [noDateFilter, setNoDateFilter] = useState<ListFilters["noDate"]>(initial.noDate);
  const [tahunFilter, setTahunFilter] = useState(initial.tahun);
  const [tanggalTerbitFrom, setTanggalTerbitFrom] = useState(initial.terbitFrom);
  const [tanggalTerbitTo, setTanggalTerbitTo] = useState(initial.terbitTo);
  const [tanggalBerakhirFrom, setTanggalBerakhirFrom] = useState(initial.berakhirFrom);
  const [tanggalBerakhirTo, setTanggalBerakhirTo] = useState(initial.berakhirTo);

  const [sortBy, setSortBy] = useState<PermitRecordSortBy>("created_at");
  const [sortDir, setSortDir] = useState<SortDirection>(getDefaultSortDirection("created_at"));

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_DEFAULT);

  const { data: permitTypes = [] } = useQuery({
    queryKey: ["permit-types", "all"],
    queryFn: getAllPermitTypes,
  });

  const { data: statuses = [] } = useQuery({
    queryKey: ["permit-status"],
    queryFn: getStatusOptions,
  });

  const { data: statusRules = [] } = useQuery({
    queryKey: ["status-rules"],
    queryFn: getActiveStatusRules,
  });

  const query: PermitRecordQuery = {
    search: search || undefined,
    permitTypeId: permitTypeFilter === "all" ? undefined : permitTypeFilter,
    statusId: typeof statusFilter === "number" ? statusFilter : undefined,
    tanpaStatus: statusFilter === "none" ? true : undefined,
    tanpaTanggal: noDateFilter || undefined,
    tahun: tahunFilter ? Number(tahunFilter) : undefined,
    tanggalBerakhirFrom: tanggalBerakhirFrom || undefined,
    tanggalBerakhirTo: tanggalBerakhirTo || undefined,
    tanggalTerbitFrom: tanggalTerbitFrom || undefined,
    tanggalTerbitTo: tanggalTerbitTo || undefined,
    sortBy,
    sortDir,
    page,
    pageSize,
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["permit-records", query],
    queryFn: () => getPermitRecordsPage(query),
  });

  const records = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const activeFilterCount = [
    permitTypeFilter !== "all",
    statusFilter !== "all",
    noDateFilter !== "",
    tahunFilter !== "",
    tanggalTerbitFrom !== "",
    tanggalTerbitTo !== "",
    tanggalBerakhirFrom !== "",
    tanggalBerakhirTo !== "",
  ].filter(Boolean).length;

  function updateSortBy(value: PermitRecordSortBy) {
    setSortBy(value);
    setSortDir(getDefaultSortDirection(value));
    setPage(1);
  }

  function toggleSortDir() {
    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    setPage(1);
  }

  function resetFilters() {
    setPermitTypeFilter("all");
    setStatusFilter("all");
    setNoDateFilter("");
    setTahunFilter("");
    setTanggalTerbitFrom("");
    setTanggalTerbitTo("");
    setTanggalBerakhirFrom("");
    setTanggalBerakhirTo("");
    setPage(1);
  }

  async function handleDelete(record: PermitRecord) {
    if (!currentUser) return;
    const confirmed = await confirm(`Hapus data izin "${record.nomor_izin ?? record.id}"?`, {
      title: "Konfirmasi Hapus",
      kind: "warning",
    });
    if (!confirmed) return;
    await deletePermitRecord(record.id, currentUser);
    refetch();
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

  return (
    <div className="panel">
      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold">Data Perizinan</h1>
        <div className="flex flex-wrap items-center gap-2">
          {currentUser && can(currentUser.role, "record:export") && (
            <ExportActions
              defaultBaseName="data-perizinan"
              disabled={isLoading || total === 0}
              onExport={async (format, targetPath) => {
                await exportPermitRecords(currentUser, format, query, targetPath);
              }}
            />
          )}
          {can(currentUser?.role, "record:create") && (
            <Link to="/permit-records/new" className="btn-primary">
              + Tambah Data
            </Link>
          )}
        </div>
      </header>

      {/* Kotak pencarian: selalu terlihat */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label htmlFor="search" className="field-label">
            Cari
          </label>
          <input
            id="search"
            className="field-input w-full"
            placeholder="Nomor izin, nama pemohon, nama usaha, jenis izin, keterangan..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            className="btn-secondary w-full sm:w-auto"
            aria-expanded={filterOpen}
            aria-controls="filter-panel"
            onClick={() => setFilterOpen((open) => !open)}
          >
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
        </div>
      </div>

      {filterOpen && (
        <PermitFilterPanel
          permitTypes={permitTypes}
          statuses={statuses}
          permitTypeFilter={permitTypeFilter}
          statusFilter={statusFilter}
          tahunFilter={tahunFilter}
          tanggalTerbitFrom={tanggalTerbitFrom}
          tanggalTerbitTo={tanggalTerbitTo}
          tanggalBerakhirFrom={tanggalBerakhirFrom}
          tanggalBerakhirTo={tanggalBerakhirTo}
          noDateFilter={noDateFilter}
          activeFilterCount={activeFilterCount}
          onPermitTypeChange={(val) => {
            setPermitTypeFilter(val);
            setPage(1);
          }}
          onStatusChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          onTahunChange={(val) => {
            setTahunFilter(val);
            setPage(1);
          }}
          onTerbitFromChange={(val) => {
            setTanggalTerbitFrom(val);
            setPage(1);
          }}
          onTerbitToChange={(val) => {
            setTanggalTerbitTo(val);
            setPage(1);
          }}
          onBerakhirFromChange={(val) => {
            setTanggalBerakhirFrom(val);
            setPage(1);
          }}
          onBerakhirToChange={(val) => {
            setTanggalBerakhirTo(val);
            setPage(1);
          }}
          onNoDateChange={(val) => {
            setNoDateFilter(val);
            setPage(1);
          }}
          onReset={resetFilters}
        />
      )}

      {/* Kontrol sort dan ukuran halaman */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="sortBy" className="field-label">
              Urutkan
            </label>
            <select
              id="sortBy"
              className="field-input"
              value={sortBy}
              onChange={(e) => updateSortBy(e.target.value as PermitRecordSortBy)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="btn-secondary btn-sm" onClick={toggleSortDir}>
            {sortDir === "asc" ? "Naik ↑" : "Turun ↓"}
          </button>
        </div>

        <div>
          <label htmlFor="pageSize" className="field-label">
            Baris per Halaman
          </label>
          <select
            id="pageSize"
            className="field-input"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-muted">Memuat...</p>
      ) : records.length === 0 ? (
        <p className="text-sm text-ink-muted">
          {total === 0 && !search && activeFilterCount === 0
            ? "Belum ada data izin."
            : "Tidak ada data izin yang cocok dengan pencarian/filter."}
        </p>
      ) : (
        <>
          <p className="mb-2 text-sm text-ink-muted">
            Menampilkan {rangeStart}-{rangeEnd} dari {total} data
          </p>

          <PermitRecordsTable
            records={records}
            statusRules={statusRules}
            userRole={currentUser?.role}
            onDelete={handleDelete}
          />

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}

export default PermitRecordsPage;