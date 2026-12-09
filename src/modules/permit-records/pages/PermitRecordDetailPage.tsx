// src/modules/permit-records/pages/PermitRecordDetailPage.tsx
import { useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { confirm } from "@tauri-apps/plugin-dialog";
import { getPermitRecordDetail, deletePermitRecord } from "../service";
import { getDocumentsForRecord } from "../documents/service";
import { useAuthStore } from "../../../store/authStore";
import { can } from "../../../lib/permissions";
import { getStorageSettings } from "../../storage-settings/service";
import { getActiveStatusRules } from "../../permit-status/service";
import { computeExpiryBadge } from "../../permit-status/expiry";
import { ExpiryIndicator } from "../../permit-status/components/ExpiryIndicator";
import { getAllOptionsForDefinitions } from "../../custom-fields/service";
import { PermitDocumentsSection } from "../components/PermitDocumentsSection";
import type { CustomFieldValueRow } from "../types";

function formatCustomValue(
  cv: CustomFieldValueRow,
  optionLabelsByDefinition: Record<number, Record<string, string>>
): string {
  switch (cv.field_type) {
    case "boolean":
      return cv.value_boolean ? "Ya" : "Tidak";
    case "integer":
      return cv.value_integer !== null ? String(cv.value_integer) : "-";
    case "decimal":
      return cv.value_decimal !== null ? String(cv.value_decimal) : "-";
    case "date":
    case "datetime":
      return cv.value_date ?? "-";
    case "select": {
      if (!cv.value_text) return "-";
      const labels = optionLabelsByDefinition[cv.custom_field_definition_id] ?? {};
      return labels[cv.value_text] ?? cv.value_text;
    }
    case "multiselect": {
      if (!cv.value_text) return "-";
      let values: string[];
      try {
        const parsed: unknown = JSON.parse(cv.value_text);
        values = Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
      } catch {
        return cv.value_text;
      }
      if (values.length === 0) return "-";
      const labels = optionLabelsByDefinition[cv.custom_field_definition_id] ?? {};
      return values.map((v) => labels[v] ?? v).join(", ");
    }
    default:
      return cv.value_text ?? "-";
  }
}


function PermitRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const recordId = Number(id);
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  
  const { data: detail, isLoading } = useQuery({
    queryKey: ["permit-record", recordId],
    queryFn: () => getPermitRecordDetail(recordId),
    enabled: !Number.isNaN(recordId),
  });

  const { data: documents = [] } = useQuery({
    queryKey: ["permit-record-documents", recordId],
    queryFn: () => getDocumentsForRecord(recordId),
    enabled: !Number.isNaN(recordId),
  });

  const selectDefinitionIds = useMemo(() => {
    const ids = (detail?.customValues ?? [])
      .filter((cv) => cv.field_type === "select" || cv.field_type === "multiselect")
      .map((cv) => cv.custom_field_definition_id);
    return Array.from(new Set(ids));
  }, [detail?.customValues]);

  const { data: selectOptions = [] } = useQuery({
    queryKey: ["custom-field-options-for-definitions", selectDefinitionIds],
    queryFn: () => getAllOptionsForDefinitions(selectDefinitionIds),
    enabled: selectDefinitionIds.length > 0,
  });

  const optionLabelsByDefinition = useMemo(() => {
    const map: Record<number, Record<string, string>> = {};
    for (const opt of selectOptions) {
      map[opt.custom_field_definition_id] ??= {};
      map[opt.custom_field_definition_id][opt.value] = opt.label;
    }
    return map;
  }, [selectOptions]);

  const { data: storageSettings } = useQuery({
    queryKey: ["storage-settings"],
    queryFn: getStorageSettings,
  });

  const { data: statusRules = [] } = useQuery({
    queryKey: ["status-rules"],
    queryFn: getActiveStatusRules,
  });

  async function handleDeleteRecord() {
    if (!currentUser) return;
    const confirmed = await confirm("Hapus data izin ini?", {
      title: "Konfirmasi Hapus",
      kind: "warning",
    });
    if (!confirmed) return;
    await deletePermitRecord(recordId, currentUser);
    navigate("/permit-records");
  }

  if (isLoading) {
    return <div className="panel">Memuat...</div>;
  }

  if (!detail?.record) {
    return (
      <div className="panel">
        <p>Data izin tidak ditemukan.</p>
        <Link to="/permit-records">Kembali</Link>
      </div>
    );
  }

  const { record, customValues } = detail;

  return (
    <div className="panel mx-auto max-w-4xl">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold">Detail Data Izin</h1>
        <div className="flex flex-wrap gap-2">
          {can(currentUser?.role, "record:update") && (
            <Link to={`/permit-records/${record.id}/edit`} className="btn-primary">
              Edit
            </Link>
          )}
          {can(currentUser?.role, "record:delete") && (
            <button className="btn-danger" onClick={handleDeleteRecord}>
              Hapus
            </button>
          )}
        </div>
      </header>

      <section className="mb-8">
        <h2 className="section-title mb-3">
          Informasi Izin
        </h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <div>
            <dt className="font-medium">Jenis Izin</dt>
            <dd>{record.permit_type_name}</dd>
          </div>
          <div>
            <dt className="font-medium">Nomor Izin</dt>
            <dd className="data-code">{record.nomor_izin}</dd>
          </div>
          <div>
            <dt className="font-medium">Nama Pemohon</dt>
            <dd>{record.nama_pemohon}</dd>
          </div>
          <div>
            <dt className="font-medium">Nama Usaha</dt>
            <dd>{record.nama_usaha ?? "-"}</dd>
          </div>
          <div>
            <dt className="font-medium">Status</dt>
            <dd style={{ color: record.status_color ?? undefined }}>{record.status_label}</dd>
          </div>
          <div>
            <dt className="font-medium">Tanggal Dokumen</dt>
            <dd>{record.tanggal_dokumen ?? "-"}</dd>
          </div>
          <div>
            <dt className="font-medium">Tanggal Terbit</dt>
            <dd>{record.tanggal_terbit ?? "-"}</dd>
          </div>
          <div>
            <dt className="font-medium">Tanggal Mulai Berlaku</dt>
            <dd>{record.tanggal_mulai_berlaku ?? "-"}</dd>
          </div>
          <div>
            <dt className="font-medium">Tanggal Berakhir</dt>
            <dd>
              {record.tanggal_berakhir ?? "-"}
              <ExpiryIndicator badge={computeExpiryBadge(record.tanggal_berakhir, statusRules, record.status_code)} />
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="font-medium">Keterangan</dt>
            <dd>{record.keterangan ?? "-"}</dd>
          </div>
        </dl>
      </section>

      {customValues.length > 0 && (
        <section className="mb-8">
          <h2 className="section-title mb-3">
            Field Tambahan
          </h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {customValues.map((cv) => (
              <div key={cv.custom_field_definition_id}>
                <dt className="font-medium">{cv.label}</dt>
                <dd>{formatCustomValue(cv, optionLabelsByDefinition)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <PermitDocumentsSection
        recordId={recordId}
        lokasiFolder={record.lokasi_folder}
        documents={documents}
        storageRoot={storageSettings?.storageRoot}
        currentUser={currentUser}
      />

      <div>
        <Link to="/permit-records">← Kembali ke daftar</Link>
      </div>
    </div>
  );
}

export default PermitRecordDetailPage;