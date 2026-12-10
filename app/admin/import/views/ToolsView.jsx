import { db } from '@/lib/db';
import Link from 'next/link';
import ImportClient from '../ImportClient';
import DownloadCenter from '@/components/DownloadCenter';
import { filterOptions } from '@/lib/stats';
import { jakartaToday } from '@/lib/format';
import ChecklistImport from '@/components/ChecklistImport';
import RecomAction from '@/components/RecomAction';
import KalibrasiSertImport from '@/components/KalibrasiSertImport';
import { loadTemplates } from '@/lib/checklistStore';


export default async function ToolsView() {
  const options = await filterOptions();
  const cls = (await loadTemplates({ withHidden: true })).map((t) => ({ k: t.k, n: t.n }));
  const today = jakartaToday();
  const recomAreas = await db()`SELECT DISTINCT area FROM recom_unit WHERE area <> '' ORDER BY area`.then((r) => r.map((x) => x.area)).catch(() => []);
  const kalAlat = await db()`SELECT id, kode, jenis_key, merk, no_seri FROM kalibrasi_alat WHERE is_active ORDER BY kode`.then((r) => r.map((x) => ({ id: Number(x.id), kode: x.kode, jenis_key: x.jenis_key, merk: x.merk, no_seri: x.no_seri }))).catch(() => []);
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
        <p className="muted">Impor Excel monitoring recommissioning (satu sheet per area) atau tambah unit satu per satu. Masa berlaku dihitung otomatis.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/recom/impor">Impor dari Excel</Link>
          <RecomAction areas={recomAreas} />
          <Link className="btn" href="/admin/recom">Lihat status</Link>
        </div>
      </section>

      <section className="card">
        <h2>Kalibrasi alat ukur</h2>
        <p className="muted">Kelola daftar alat dan cetak tag peringatan untuk alat yang belum dikalibrasi atau expired.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/kalibrasi/alat">Kelola alat</Link>
          <Link className="btn" href="/admin/kalibrasi/tag">Tag peringatan</Link>
          <Link className="btn" href="/admin/kalibrasi">Lihat data kalibrasi</Link>
        </div>
        <h3 style={{ marginTop: 14 }}>Update dari sertifikat kalibrasi</h3>
        <p className="muted small">Upload sertifikat (PDF atau foto, maks 4 MB). Tanggal kalibrasi dan tanggal kadaluarsa dibaca otomatis, lalu dicocokkan ke alat lewat kode di nama file atau nomor seri. Alat yang belum terdaftar dibuat otomatis.</p>
        <KalibrasiSertImport alat={kalAlat} />
      </section>

      <section className="card">
        <h2>P2H operator</h2>
        <p className="muted">Daftarkan unit P2H dan cetak QR untuk operator.</p>
        <div className="row">
          <Link className="btn primary" href="/admin/p2h/unit">Unit dan QR P2H</Link>
          <Link className="btn" href="/admin/p2h">Lihat hasil P2H</Link>
        </div>
      </section>

      <section className="card">
        <h2>Sertifikat dan SIO</h2>
        <p className="muted">Tambah, upload, edit, dan hapus sertifikat atau SIO ada di tab Sertifikat.</p>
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
