import Link from 'next/link';
import SertDelete from '@/components/SertDelete';
import SertFileLink from '@/components/SertFileLink';
import { fmtDate } from '@/lib/format';
import { loadSertifikat, sertParams } from '@/lib/sertifikat';
import { sertName } from '@/lib/sertShared';
import { qs } from '@/lib/qs';

// Kelola sertifikat dan permit keahlian: tambah / upload, edit, hapus (semua riwayat tampil).
export default async function SertView({ searchParams }) {
  const f = sertParams({ ...(searchParams || {}), q: (searchParams && searchParams.sq) || '' });
  let data = null;
  try {
    data = await loadSertifikat({ ...f, all: true });
  } catch {
    data = null;
  }
  return (
    <>
      <div className="row spread">
        <p className="muted">Tambah, edit, atau hapus sertifikat dan permit keahlian. Upload PDF atau foto, kolom terisi otomatis dan bisa diedit sebelum disimpan.</p>
        <Link className="btn primary" href="/admin/sertifikat/tambah">+ Tambah / upload sertifikat</Link>
      </div>
      <div className="row noprint">
        <Link className={`chip${f.v === 'sert' ? ' on' : ''}`} href={`/admin/import${qs({ tab: 'sertifikat', sq: f.q })}`}>Sertifikat{data ? ` (${data.nSert})` : ''}</Link>
        <Link className={`chip${f.v === 'permit' ? ' on' : ''}`} href={`/admin/import${qs({ tab: 'sertifikat', v: 'permit', sq: f.q })}`}>Permit keahlian{data ? ` (${data.nPermit})` : ''}</Link>
      </div>
      <form className="card filters" method="get" action="/admin/import?tab=sertifikat">
        <input type="hidden" name="tab" value="sertifikat" />
        {f.v === 'permit' && <input type="hidden" name="v" value="permit" />}
        <div className="filter-grid">
          <label className="field"><span>Cari</span><input type="search" name="sq" defaultValue={f.q} placeholder="nama, jabatan, no. sertifikat…" /></label>
        </div>
        <div className="row"><button className="btn primary" type="submit">Terapkan</button></div>
      </form>
      {!data && <div className="card empty"><p className="muted">Tabel sertifikat belum siap. Muat ulang setelah aplikasi dijalankan ulang.</p></div>}
      {data && (
        <div className="tscroll uji-list">
          <table>
            <thead>
              <tr><th className="no">No</th><th>Nama</th><th>Jenis</th><th>Bidang / kualifikasi</th><th>No. sertifikat</th><th>Berlaku sampai</th><th>Status</th><th>File</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {data.rows.map((r, i) => (
                <tr key={r.id} className={r.st.key === 'old' ? 'muted' : ''}>
                  <td className="no">{i + 1}</td>
                  <td><b>{r.nama}</b></td>
                  <td>{sertName(r.jenis_key)}</td>
                  <td>{r.bidang || '–'}</td>
                  <td>{r.no_sertifikat || '–'}</td>
                  <td><b>{fmtDate(r.berlaku_sampai)}</b></td>
                  <td><span className={`pill st-${r.st.key === 'old' ? 'ok' : r.st.key}`}>{r.st.label}</span></td>
                  <td>{r.file_id ? <SertFileLink id={r.file_id} page={r.file_page || 1} /> : '–'}</td>
                  <td className="nowrap"><Link className="btn sm" href={`/admin/sertifikat/edit?id=${r.id}`}>Edit</Link> <SertDelete id={r.id} /></td>
                </tr>
              ))}
              {!data.rows.length && <tr><td colSpan={9} className="muted" style={{ padding: 18 }}>Belum ada data{f.q ? ' yang cocok' : ''}.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
