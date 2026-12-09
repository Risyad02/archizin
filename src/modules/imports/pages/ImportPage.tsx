import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../../../store/authStore";
import { getActivePermitTypes } from "../../permit-types/service";
import { getStatusOptions } from "../../permit-status/service";
import { getFieldsForPermitType, getAllOptionsForDefinitions } from "../../custom-fields/service";
import type { CustomFieldDefinition, CustomFieldOption } from "../../custom-fields/types";
import { parseImportFile, type ParsedSheet } from "../parser";
import {
  suggestColumnMapping,
  validateImportRows,
  type ImportTargetKey,
} from "../validator";
import { executeImportBatch, type ExecuteImportSummary } from "../service";
import { ImportHistoryPanel } from "../components/ImportHistoryPanel";

const CORE_TARGET_OPTIONS: { value: ImportTargetKey; label: string }[] = [
  { value: "", label: "-- Abaikan kolom --" },
  { value: "permit_type", label: "Jenis Izin (kode/nama)" },
  { value: "nomor_izin", label: "Nomor Izin *" },
  { value: "nama_pemohon", label: "Nama Pemohon / Instansi *" },
  { value: "nama_usaha", label: "Nama Usaha" },
  { value: "tanggal_dokumen", label: "Tanggal Dokumen" },
  { value: "tanggal_terbit", label: "Tanggal Terbit" },
  { value: "tanggal_mulai_berlaku", label: "Tanggal Mulai Berlaku" },
  { value: "tanggal_berakhir", label: "Tanggal Berakhir" },
  { value: "status", label: "Status Izin" },
  { value: "keterangan", label: "Keterangan" },
];

export function ImportPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const queryClient = useQueryClient();

  const [fileName, setFileName] = useState<string>("");
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);

  const [defaultPermitTypeId, setDefaultPermitTypeId] = useState<number | "">("");
  const [defaultStatusId, setDefaultStatusId] = useState<number | "">("");
  const [mapping, setMapping] = useState<Record<string, ImportTargetKey>>({});

  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ExecuteImportSummary | null>(null);

  const permitTypesQuery = useQuery({
    queryKey: ["permit-types", "active"],
    queryFn: getActivePermitTypes,
  });

  const statusesQuery = useQuery({
    queryKey: ["permit-status"],
    queryFn: getStatusOptions,
  });

  const customFieldsQuery = useQuery<CustomFieldDefinition[]>({
    queryKey: ["custom-fields", defaultPermitTypeId],
    queryFn: () => getFieldsForPermitType(Number(defaultPermitTypeId)),
    enabled: defaultPermitTypeId !== "",
  });

  const customFieldIds = useMemo(
    () => (customFieldsQuery.data ?? []).map((f) => f.id),
    [customFieldsQuery.data]
  );

  const optionsQuery = useQuery<CustomFieldOption[]>({
    queryKey: ["custom-field-options", customFieldIds],
    queryFn: () => getAllOptionsForDefinitions(customFieldIds),
    enabled: customFieldIds.length > 0,
  });

  const validation = useMemo(() => {
    if (!sheet || !permitTypesQuery.data || !statusesQuery.data) return null;

    const customFieldsByPermitType = new Map<number, CustomFieldDefinition[]>();
    if (defaultPermitTypeId !== "" && customFieldsQuery.data) {
      customFieldsByPermitType.set(Number(defaultPermitTypeId), customFieldsQuery.data);
    }

    const optionsByFieldId = new Map<number, CustomFieldOption[]>();
    for (const opt of optionsQuery.data ?? []) {
      const list = optionsByFieldId.get(opt.custom_field_definition_id) ?? [];
      list.push(opt);
      optionsByFieldId.set(opt.custom_field_definition_id, list);
    }

    return validateImportRows(sheet.rows, {
      mapping,
      permitTypes: permitTypesQuery.data,
      statuses: statusesQuery.data,
      defaultPermitTypeId: defaultPermitTypeId === "" ? null : Number(defaultPermitTypeId),
      defaultStatusId: defaultStatusId === "" ? null : Number(defaultStatusId),
      customFieldsByPermitType,
      optionsByFieldId,
    });
  }, [
    sheet,
    mapping,
    permitTypesQuery.data,
    statusesQuery.data,
    defaultPermitTypeId,
    defaultStatusId,
    customFieldsQuery.data,
    optionsQuery.data,
  ]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setParseError(null);
    setImportError(null);
    setSummary(null);
    setSheet(null);
    if (!file) return;

    setParsing(true);
    setFileName(file.name);
    try {
      const ext = file.name.trim().toLowerCase().split(".").pop() ?? "";
      const content = ext === "csv" ? await file.text() : await file.arrayBuffer();
      const parsed = await parseImportFile(file.name, content);
      setSheet(parsed);
      setMapping(suggestColumnMapping(parsed.headers, customFieldsQuery.data ?? []));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Gagal membaca berkas impor");
    } finally {
      setParsing(false);
    }
  }

  async function handleRunImport() {
    if (!currentUser || !sheet || !validation) return;
    setImportError(null);
    setImporting(true);
    try {
      const result = await executeImportBatch(currentUser, {
        filename: fileName,
        totalRows: sheet.totalRows,
        validRows: validation.validRows,
        validationErrors: validation.errors,
      });
      setSummary(result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["import-history"] }),
        queryClient.invalidateQueries({ queryKey: ["permit-records"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["rekap"] }),
      ]);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Gagal menjalankan impor");
    } finally {
      setImporting(false);
    }
  }

  if (!currentUser) return null;

  const targetOptions: { value: ImportTargetKey; label: string }[] = [
    ...CORE_TARGET_OPTIONS,
    ...(customFieldsQuery.data ?? []).map((cf) => ({
      value: `cf:${cf.id}` as ImportTargetKey,
      label: `Custom: ${cf.label}${cf.is_required ? " *" : ""}`,
    })),
  ];

  const isMasterLoading = permitTypesQuery.isLoading || statusesQuery.isLoading;
  const masterError = permitTypesQuery.isError || statusesQuery.isError;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Impor Data Izin</h1>
          <p className="text-sm text-ink-muted">
            Unggah berkas Excel (.xlsx) atau CSV (.csv), petakan kolom, lalu periksa validasi sebelum menyimpan.
          </p>
        </div>
        <Link to="/permit-records" className="btn-secondary btn-sm">
          Lihat Daftar Izin
        </Link>
      </div>

      {isMasterLoading ? (
        <div className="panel text-sm text-ink-muted">Memuat master jenis izin dan status...</div>
      ) : masterError ? (
        <div role="alert" className="panel text-sm text-danger">
          Gagal memuat data master jenis izin atau status.
        </div>
      ) : (
        <section className="panel space-y-5">
          <div>
            <label htmlFor="import-file-input" className="field-label">
              1. Pilih Berkas (.xlsx atau .csv)
            </label>
            <input
              id="import-file-input"
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="field-input w-full max-w-md"
            />
            {parsing && <p className="mt-2 text-sm text-ink-muted">Membaca berkas...</p>}
            {parseError && (
              <p role="alert" className="mt-2 text-sm text-danger">
                {parseError}
              </p>
            )}
          </div>

          {sheet && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="default-permit-type" className="field-label">
                    Jenis Izin Default (opsional jika kolom Jenis Izin dipetakan)
                  </label>
                  <select
                    id="default-permit-type"
                    className="field-input w-full"
                    value={defaultPermitTypeId}
                    onChange={(e) =>
                      setDefaultPermitTypeId(e.target.value ? Number(e.target.value) : "")
                    }
                  >
                    <option value="">-- Dari kolom berkas --</option>
                    {(permitTypesQuery.data ?? []).map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.code} — {pt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="default-status" className="field-label">
                    Status Default (opsional jika kolom Status dipetakan)
                  </label>
                  <select
                    id="default-status"
                    className="field-input w-full"
                    value={defaultStatusId}
                    onChange={(e) =>
                      setDefaultStatusId(e.target.value ? Number(e.target.value) : "")
                    }
                  >
                    <option value="">-- Dari kolom berkas --</option>
                    {(statusesQuery.data ?? []).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <h2 className="section-title">2. Pemetaan Kolom ({sheet.totalRows} baris data)</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sheet.headers.map((header) => (
                    <div key={header} className="rounded border border-line bg-paper p-2.5">
                      <label htmlFor={`map-${header}`} className="field-label truncate" title={header}>
                        Kolom: {header}
                      </label>
                      <select
                        id={`map-${header}`}
                        className="field-input w-full text-sm"
                        value={mapping[header] ?? ""}
                        onChange={(e) =>
                          setMapping((prev) => ({
                            ...prev,
                            [header]: e.target.value as ImportTargetKey,
                          }))
                        }
                      >
                        {targetOptions.map((opt) => (
                          <option key={opt.value || "_ignore"} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="section-title">3. Pratinjau 5 Baris Pertama</h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-ink-muted">
                        <th className="py-1.5 pr-3">Baris</th>
                        {sheet.headers.map((h) => (
                          <th key={h} className="py-1.5 pr-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sheet.rows.slice(0, 5).map((row) => (
                        <tr key={row.rowNumber} className="border-b border-line/50">
                          <td className="py-1.5 pr-3 data-code">{row.rowNumber}</td>
                          {sheet.headers.map((h) => (
                            <td key={h} className="py-1.5 pr-3">
                              {row.cells[h] || "-"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {validation && (
                <div className="rounded border border-line bg-paper p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm">
                      <span className="font-semibold">Hasil Validasi: </span>
                      <span>{validation.validRows.length} baris siap diimpor</span>
                      {" · "}
                      <span className={validation.errors.length > 0 ? "text-danger font-medium" : ""}>
                        {validation.errors.length} baris bermasalah
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={importing || validation.validRows.length === 0}
                      onClick={() => void handleRunImport()}
                    >
                      {importing
                        ? "Mengimpor..."
                        : `Mulai Impor (${validation.validRows.length} baris)`}
                    </button>
                  </div>

                  {validation.errors.length > 0 && (
                    <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-danger">
                      {validation.errors.slice(0, 50).map((err, idx) => (
                        <li key={`${err.rowNumber}-${idx}`}>
                          Baris {err.rowNumber} [{err.columnName ?? "-"}]: {err.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {importError && (
                <p role="alert" className="text-sm text-danger">
                  {importError}
                </p>
              )}

              {summary && (
                <div className="rounded border border-accent bg-accent-soft p-4 text-sm space-y-1">
                  <p className="font-semibold text-accent-strong">
                    Impor Selesai (Batch #{summary.importId})
                  </p>
                  <p>
                    Berhasil: {summary.successCount} · Gagal: {summary.failCount} · Total:{" "}
                    {summary.totalRows}
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      <ImportHistoryPanel actor={currentUser} />
    </div>
  );
}
