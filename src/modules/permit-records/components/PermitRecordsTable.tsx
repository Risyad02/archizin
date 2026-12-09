import { Link } from "react-router-dom";
import { can, type Role } from "../../../lib/permissions";
import { computeExpiryBadge } from "../../permit-status/expiry";
import { ExpiryIndicator } from "../../permit-status/components/ExpiryIndicator";
import type { StatusRule } from "../../permit-status/types";
import type { PermitRecord } from "../types";

interface PermitRecordsTableProps {
  records: PermitRecord[];
  statusRules: StatusRule[];
  userRole: Role | null | undefined;
  onDelete: (record: PermitRecord) => void;
}

export function PermitRecordsTable({
  records,
  statusRules,
  userRole,
  onDelete,
}: PermitRecordsTableProps) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="px-3 py-2 font-medium">Nomor Izin</th>
              <th className="px-3 py-2 font-medium">Pemohon</th>
              <th className="px-3 py-2 font-medium">Jenis Izin</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Berlaku s.d.</th>
              <th className="px-3 py-2">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0 hover:bg-accent-soft/40">
                <td className="data-code px-3 py-3">{r.nomor_izin}</td>
                <td className="px-3 py-3">{r.nama_pemohon}</td>
                <td className="px-3 py-3">{r.permit_type_name}</td>
                <td className="px-3 py-3 font-medium" style={{ color: r.status_color ?? undefined }}>
                  {r.status_label}
                </td>
                <td className="px-3 py-3">
                  {r.tanggal_berakhir ?? "-"}
                  <ExpiryIndicator badge={computeExpiryBadge(r.tanggal_berakhir, statusRules, r.status_code)} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-2">
                    <Link to={`/permit-records/${r.id}`} className="btn-secondary btn-sm">
                      Detail
                    </Link>
                    {can(userRole, "record:delete") && (
                      <button type="button" className="btn-danger btn-sm" onClick={() => onDelete(r)}>
                        Hapus
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {records.map((r) => (
          <li key={r.id} className="item-row">
            <p className="data-code">{r.nomor_izin}</p>
            <p className="font-medium">{r.nama_pemohon}</p>
            <p className="text-sm text-ink-muted">{r.permit_type_name}</p>
            <p className="mt-1 text-sm">
              <span className="font-medium" style={{ color: r.status_color ?? undefined }}>
                {r.status_label}
              </span>
              <span className="text-ink-muted"> · s.d. {r.tanggal_berakhir ?? "-"}</span>
              <ExpiryIndicator badge={computeExpiryBadge(r.tanggal_berakhir, statusRules, r.status_code)} />
            </p>
            <div className="mt-3 flex gap-2">
              <Link to={`/permit-records/${r.id}`} className="btn-secondary btn-sm">
                Detail
              </Link>
              {can(userRole, "record:delete") && (
                <button type="button" className="btn-danger btn-sm" onClick={() => onDelete(r)}>
                  Hapus
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
