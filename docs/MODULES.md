# Peta modul

Tanggal 22 Desember 2026 · Commit acuan `b248a2c` · Pemilik pengembang
Sumber bukti — `src/modules/*`, `src/lib/permissions.ts` dan DoD §5.

Path relatif terhadap `src/modules/`. Tabel adalah referensi SQL langsung di modul. Akses lewat service modul lain mengikuti entri tujuan. `logAudit` menulis `audit_logs` melalui pustaka bersama. Aksi menunjukkan `assertCan` eksplisit, bukan seluruh akses UI. Nomor mengacu ke [Register Utang](../DEFINITION_OF_DONE.md).

## audit-log

Telusuri aktivitas.

- `service.ts` — `getRecentAuditLogs`
- Tabel — `users`, `audit_logs`
- Aksi — `audit:view`
- Test — `repository.test.ts`, `service.roles.test.ts`, `service.test.ts`
- Utang terkait — #23

## auth

Setup admin dan autentikasi.

- `service.ts` — `validateUsername`, `validatePassword`, `needsInitialSetup`, `createFirstAdmin`, `login`, `logout`
- Tabel — `roles`, `users`
- Aksi — —
- Test — `pages/LoginPage.test.tsx`, `service.test.ts`
- Utang terkait — #34

## backup

Cadangkan dan pulihkan arsip.

- `service.ts` — `getBackupHistory`, `createBackup`, `inspectBackupFile`, `restoreFromBackup`
- Tabel — `backup_records`
- Aksi — `backup:manage`
- Test — `service.integration.test.ts`
- Utang terkait — #5, #26, #29, #30, #33

## custom-fields

Kelola definisi dan pilihan.

- `service.ts` — `validateFieldKey`, `isValidFieldType`, `getFieldsForPermitType`, `addField`, `getOptionsForField`, `getAllOptionsForField`, `addFieldOption`, `deactivateFieldOption`, `getAllOptionsForDefinitions`
- Tabel — `custom_field_definitions`, `custom_field_options`
- Aksi — `custom_field:manage`
- Test — `service.test.ts`
- Utang terkait — #18

## dashboard

Ringkas indikator serta aktivitas.

- `service.ts` — `getDashboardSummary`, `getRecentActivity`
- Tabel — `users`, `permit_types`, `permit_status`, `permit_records`, `document_links`, `audit_logs`
- Aksi — `audit:view`
- Test — `activity.test.ts`, `archiveHealth.test.ts`, `chartGeometry.test.ts`, `dashboard.repository.integration.test.ts`, `daysLabel.test.ts`, `expiryQuery.test.ts`, `expiryWindow.test.ts`, `headline.test.ts`, `service.test.ts`, `stats.test.ts`
- Utang terkait — #23, #25

## exports

Ekspor data dan riwayat.

- `service.ts` — `exportPermitRecords`, `exportRekapTable`
- Tabel — `exports`
- Aksi — `record:export`
- Test — `generators.test.ts`, `service.integration.test.ts`
- Utang terkait — #25

## imports

Validasi, impor dan pembatalan.

- `service.ts` — `toStoredFilename`, `startImport`, `finishImport`, `undoImport`, `getImportHistory`, `getImportErrorReport`, `executeImportBatch`
- Tabel — `permit_records`, `imports`, `import_errors`
- Aksi — `import:run`
- Test — `executeImport.integration.test.ts`, `pages/ImportPage.test.tsx`, `parser.test.ts`, `repository.integration.test.ts`, `service.integration.test.ts`, `validator.test.ts`
- Utang terkait — #12, #25

## permit-records

Kelola izin, folder dan dokumen.

- `documents/service.ts` — `getDocumentsForRecord`, `addDocumentFromFile`, `removeDocumentLink`, `openDocumentFile`, `validateDocumentStatus`, `validateAllDocumentsForRecord`
- `service.ts` — `validateCoreFields`, `validateCustomFieldValues`, `getPermitRecords`, `getPermitRecordDetail`, `createPermitRecord`, `checkPermitRecordFolderRename`, `updatePermitRecord`, `deletePermitRecord`, `getExpiryWarningDays`, `openRecordFolder`, `createRecordFolderManually`, `getPermitRecordsPage`
- Tabel — `permit_types`, `custom_field_definitions`, `permit_status`, `permit_records`, `custom_field_values`, `document_links`
- Aksi — `document:add`, `document:open`, `document:remove`, `document:validate`, `record:create`, `record:delete`, `record:update`
- Test — `documents/service.test.ts`, `folderSync.test.ts`, `listFilters.test.ts`, `pages/PermitRecordFormPage.test.tsx`, `pages/PermitRecordsPage.test.tsx`, `repository.integration.test.ts`, `searchPermitRecords.integration.test.ts`, `searchQuery.test.ts`, `service.test.ts`
- Utang terkait — #12, #27, #28, #33

## permit-status

Baca status dan aturan masa berlaku.

- `service.ts` — `getStatusOptions`, `getActiveStatusRules`
- Tabel — `permit_status`, `status_rules`
- Aksi — —
- Test — `expiry.test.ts`
- Utang terkait — —

## permit-types

Kelola jenis izin.

- `service.ts` — `validateCode`, `validateName`, `getActivePermitTypes`, `getAllPermitTypes`, `createPermitType`
- Tabel — `permit_types`
- Aksi — `permit_type:manage`
- Test — `allPermitTypes.test.ts`, `service.test.ts`
- Utang terkait — —

## rekap

Susun rekap per periode.

- `service.ts` — `getRekap`
- Tabel — `permit_types`, `permit_status`, `permit_records`
- Aksi — —
- Test — `cellLinks.test.ts`, `crossTab.test.ts`, `periodLabels.test.ts`, `periods.test.ts`, `rekap.repository.integration.test.ts`, `rekapQuery.test.ts`, `service.test.ts`
- Utang terkait — #25

## storage-settings

Siapkan lokasi dan template.

- `service.ts` — `getStorageSettings`, `needsStorageSetup`, `getActiveFolderTemplate`, `setupStorage`
- Tabel — `folder_templates`, `storage_settings`
- Aksi — —
- Test — `service.test.ts`
- Utang terkait — #15, #16, #32

## Riwayat dokumen

- 22 Desember 2026 — Inventaris awal dari ekspor service, SQL, pemeriksaan izin dan berkas test.
