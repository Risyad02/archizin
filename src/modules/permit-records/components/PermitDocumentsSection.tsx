import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { confirm, open } from "@tauri-apps/plugin-dialog";
import { can } from "../../../lib/permissions";
import type { AuthUser } from "../../auth/types";
import {
  addDocumentFromFile,
  openDocumentFile,
  removeDocumentLink,
  validateAllDocumentsForRecord,
} from "../documents/service";
import type { DocumentLink } from "../documents/types";
import { createRecordFolderManually, openRecordFolder } from "../service";

interface PermitDocumentsSectionProps {
  recordId: number;
  lokasiFolder: string | null;
  documents: DocumentLink[];
  storageRoot: string | null | undefined;
  currentUser: AuthUser | null;
}

function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

function documentStatusLabel(status: DocumentLink["status"]): string {
  switch (status) {
    case "valid":
      return "Tersedia";
    case "not_found":
      return "File tidak ditemukan";
    case "unreachable":
      return "Tidak bisa diakses";
    case "needs_auth":
      return "Perlu autentikasi";
    default:
      return "Belum dicek";
  }
}

export function PermitDocumentsSection({
  recordId,
  lokasiFolder,
  documents,
  storageRoot,
  currentUser,
}: PermitDocumentsSectionProps) {
  const queryClient = useQueryClient();
  const [addingDocument, setAddingDocument] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [documentError, setDocumentError] = useState<string | null>(null);

  const hasFolder = Boolean(lokasiFolder);

  async function handleOpenFolder(folderPath: string) {
    if (!currentUser || !storageRoot) return;
    try {
      await openRecordFolder(folderPath, storageRoot, currentUser);
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Gagal membuka folder");
    }
  }

  async function handleOpenFile(doc: DocumentLink) {
    if (!currentUser || !storageRoot) return;
    try {
      await openDocumentFile(doc, storageRoot, currentUser);
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Gagal membuka file");
    }
  }

  async function handleAddDocument(folderPath: string) {
    setDocumentError(null);
    const selected = await open({ directory: false, multiple: false });
    if (typeof selected !== "string") return;

    setAddingDocument(true);
    try {
      await addDocumentFromFile(recordId, folderPath, selected, currentUser!);
      await queryClient.invalidateQueries({ queryKey: ["permit-record-documents", recordId] });
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Gagal menambahkan dokumen");
    } finally {
      setAddingDocument(false);
    }
  }

  async function handleCreateFolderManually() {
    if (!currentUser) return;
    setDocumentError(null);
    setCreatingFolder(true);
    try {
      await createRecordFolderManually(recordId, currentUser);
      await queryClient.invalidateQueries({ queryKey: ["permit-record", recordId] });
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Gagal membuat folder");
    } finally {
      setCreatingFolder(false);
    }
  }

  async function handleValidateDocuments() {
    if (!currentUser) return;
    setDocumentError(null);
    try {
      await validateAllDocumentsForRecord(recordId, currentUser);
      await queryClient.invalidateQueries({ queryKey: ["permit-record-documents", recordId] });
    } catch (err) {
      setDocumentError(err instanceof Error ? err.message : "Gagal memeriksa status dokumen");
    }
  }

  async function handleDeleteDocument(docId: number) {
    const confirmed = await confirm(
      "Hapus tautan dokumen ini? File fisik di folder TIDAK akan dihapus.",
      { title: "Konfirmasi Hapus Tautan", kind: "warning" }
    );
    if (!confirmed) return;
    await removeDocumentLink(docId, currentUser!);
    await queryClient.invalidateQueries({ queryKey: ["permit-record-documents", recordId] });
  }

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="section-title">Dokumen</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-secondary"
            disabled={!hasFolder}
            onClick={() => lokasiFolder && handleOpenFolder(lokasiFolder)}
          >
            Buka Folder
          </button>
          {documents.length > 0 && can(currentUser?.role, "document:validate") && (
            <button type="button" className="btn-secondary" onClick={handleValidateDocuments}>
              Cek Status Dokumen
            </button>
          )}
          {can(currentUser?.role, "document:add") && (
            <button
              type="button"
              className="btn-primary"
              disabled={!hasFolder || addingDocument}
              onClick={() => lokasiFolder && handleAddDocument(lokasiFolder)}
            >
              {addingDocument ? "Menambahkan..." : "Tambah Dokumen"}
            </button>
          )}
        </div>
      </div>

      {!hasFolder && (
        <div className="mb-3">
          <p className="mb-2 text-sm text-ink-muted">
            Folder penyimpanan belum tersedia untuk data izin ini (kemungkinan pembuatan folder
            otomatis sempat gagal).
          </p>
          {can(currentUser?.role, "record:update") && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={creatingFolder}
              onClick={handleCreateFolderManually}
            >
              {creatingFolder ? "Membuat Folder..." : "Buat Folder Sekarang"}
            </button>
          )}
        </div>
      )}

      {documentError && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {documentError}
        </p>
      )}

      {documents.length === 0 ? (
        <p className="text-sm text-ink-muted">Belum ada dokumen ditambahkan.</p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="item-row flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="data-code truncate">{fileNameFromPath(doc.url)}</p>
                <p className={`text-xs ${doc.status === "valid" ? "text-ink-muted" : "text-danger"}`}>
                  {documentStatusLabel(doc.status)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => handleOpenFile(doc)}
                >
                  Buka File
                </button>
                {can(currentUser?.role, "document:remove") && (
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    onClick={() => handleDeleteDocument(doc.id)}
                  >
                    Hapus Tautan
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
