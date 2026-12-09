import { db } from '@/lib/db';
import Link from 'next/link';
import ImportClient from '../ImportClient';
import DownloadCenter from '@/components/DownloadCenter';
import { filterOptions } from '@/lib/stats';
import { jakartaToday } from '@/lib/format';
import ChecklistImport from '@/components/ChecklistImport';
import { loadTemplates } from '@/lib/checklistStore';


export default async function ToolsView() {
  const options = await filterOptions();
  const cls = (await loadTemplates({ withHidden: true })).map((t) => ({ k: t.k, n: t.n }));
  const today = jakartaToday();
  const [c] = await db()`
    SELECT COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE is_active)::int AS aktif,
           (SELECT COUNT(*)::int FROM inspections WHERE kind = 'inspeksi') AS inspeksi
      FROM assets`;

  return (
    <>
      <p className="muted">
        {c.aktif.toLocaleString('id-ID')} aset aktif dari {c.total.toLocaleString('id-ID')} aset · {c.inspeksi.toLocaleString('id-ID')} inspeksi tersimpan.
      </p>

      <section className="card">
        <h2>Impor dari Excel</h2>
        <p className="muted">
          Pakai ekspor dari dashboard Tableau (tab Mapping Detail Jenis &amp; Lokasi) atau template di bawah. Header dikenali otomatis. Setiap aset baru otomatis mendapat link dan QR sendiri.
        </p>
        <ImportClient />
      </section>

      <section className="card">
        <h2>Impor daftar checklist dari Excel</h2>
        <p className="muted">
          Tambah banyak checklist sekaligus atau perbarui poin checklist yang sudah ada. Kolom: Item SPIP, Dasar regulasi / acuan, Poin pemeriksaan (satu per baris), dan Kata kunci jenis aset. Pratinjau tampil sebelum disimpan.
        </p>
        <ChecklistImport existing={cls} />
      </section>

      <section className="card">
        <h2>Commissioning dan Re-commissioning unit</h2>
        <p className="muted">Impor Excel monitoring recommissioning (satu sheet per area). Masa berlaku dihitung otomatis dan unit yang expired atau belum recom terpantau.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/recom/impor">Impor dari Excel</Link>
          <Link className="btn" href="/admin/recom">Lihat status</Link>
        </div>
      </section>

      <section className="card">
        <h2>Sertifikat dan permit keahlian</h2>
        <p className="muted">Tambah, upload, edit, dan hapus sertifikat atau permit keahlian ada di tab Sertifikat.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/import?tab=sertifikat">Kelola sertifikat</Link>
          <Link className="btn" href="/admin/sertifikat">Lihat status</Link>
        </div>
      </section>

      <section className="card">
        <h2>Uji riksa peralatan</h2>
        <p className="muted">Riwayat sertifikat dan masa berlaku uji riksa. Impor Excel dan upload PDF selalu tampil di pratinjau yang bisa diedit sebelum disimpan.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/uji-riksa/tambah">+ Tambah / impor / upload PDF</Link>
          <Link className="btn" href="/admin/uji-riksa">Lihat status expired</Link>
        </div>
      </section>

      <DownloadCenter options={options} year={Number(today.slice(0, 4))} today={today} />
    </>
  );
}
