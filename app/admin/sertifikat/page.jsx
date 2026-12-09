import Link from 'next/link';
import AutoFilter from '@/components/AutoFilter';
import SertDelete from '@/components/SertDelete';
import SertFileLink from '@/components/SertFileLink';
import { fmtDate } from '@/lib/format';
import { loadSertifikat, sertParams } from '@/lib/sertifikat';
import { SERT_BY_KEY, SERT_JENIS, SOON_DAYS, sertName, sisaText } from '@/lib/sertShared';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Sertifikat keahlian' };

const pct = (n, t) => (t ? `${((n / t) * 100).toFixed(1).replace('.', ',')}%` : '0%');

export default async function Page({ searchParams }) {
  const f = sertParams(searchParams || {});
  let data = null;
  try {
    data = await loadSertifikat(f);
  } catch {
    data = null;
  }
  const k = data && data.kpi;
  const tiles = k ? [
    ['Total sertifikat', k.total, `${k.orang} orang`, 'var(--c-plan)', ''],
    ['Aktif', k.ok, `sisa lebih dari ${SOON_DAYS} hari`, '#0d9488', 'ok'],
    ['Segera habis', k.soon, `${SOON_DAYS} hari atau kurang`, '#f59e0b', 'soon'],
    ['Kedaluwarsa', k.exp, `${k.orangExp} orang perlu diperbarui`, '#dc2626', 'exp'],
  ] : [];

  return (
    <>
      <div className="page-h row spread">
        <div>
          <h1>Sertifikat keahlian personel</h1>
          <p className="muted">Status aktif atau kedaluwarsa dihitung dari tanggal berlaku pada sertifikat. Upload PDF atau foto sertifikat, kolomnya terisi otomatis.</p>
        </div>
        <Link className="btn primary" href="/admin/sertifikat/tambah">+ Tambah / upload sertifikat</Link>
      </div>

      {!data && <div className="card empty"><p className="muted">Tabel sertifikat belum siap. Muat ulang halaman ini setelah aplikasi dijalankan ulang, atau jalankan db/migrations/010-sertifikat.sql.</p></div>}

      {data && (
        <>
          {k.exp > 0 && (
            <div className="card kal-warn noprint" role="alert">
              <div><b>{k.exp} sertifikat kedaluwarsa</b> ({k.orangExp} orang). Pemegangnya tidak boleh ditugaskan pada pekerjaan yang mewajibkan sertifikat tersebut sampai diperpanjang.</div>
              <Link className="btn primary" href="/admin/sertifikat?st=exp">Lihat yang kedaluwarsa</Link>
            </div>
          )}
          <div className="kpis">
            {tiles.map(([l, v, s, c, key]) => (
              <Link key={l} className={`tile tile-link${f.st === key && key ? ' on' : ''}`} style={{ '--tc': c }} href={`/admin/sertifikat${qs({ st: key && f.st !== key ? key : '', j: f.j, q: f.q })}`}>
                <div className="tile-l">{l}</div>
                <div className="tile-v">{v}{key ? <span className="tile-pct">{pct(v, k.total)}</span> : null}</div>
                <div className="tile-s">{s}</div>
              </Link>
            ))}
          </div>

          <form className="card filters" method="get" action="/admin/sertifikat">
            <div className="filter-grid">
              <label className="field"><span>Status</span>
                <select name="st" defaultValue={f.st}>
                  <option value="">Terkini (semua)</option>
                  <option value="ok">Aktif</option>
                  <option value="soon">Segera habis</option>
                  <option value="exp">Kedaluwarsa</option>
                  <option value="old">Riwayat (sudah diperbarui)</option>
                </select>
              </label>
              <label className="field"><span>Jenis sertifikat</span>
                <select name="j" defaultValue={f.j}>
                  <option value="">(Semua)</option>
                  {SERT_JENIS.map((j) => <option key={j.key} value={j.key}>{j.short}</option>)}
                </select>
              </label>
              <label className="field"><span>Cari</span><input type="search" name="q" defaultValue={f.q} placeholder="nama, NRP, jabatan, no. sertifikat…" /></label>
            </div>
            <AutoFilter />
            <noscript><button className="btn primary">Terapkan</button></noscript>
          </form>

          <h2 className="sec">Daftar sertifikat ({data.rows.length})</h2>
          <div className="tscroll uji-list">
            <table>
              <thead>
                <tr>
                  <th className="no">No</th><th>Nama</th><th>NRP</th><th>Jabatan</th><th>Jenis sertifikat</th><th>Bidang / kualifikasi</th><th>No. sertifikat</th><th>Penerbit</th>
                  <th>Tanggal terbit</th><th>Berlaku sampai</th><th>Sisa</th><th>Status</th><th>File</th><th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r, i) => (
                  <tr key={r.id} className={r.st.key === 'exp' ? 'uji-row-exp' : r.st.key === 'soon' ? 'uji-row-soon' : r.st.key === 'old' ? 'muted' : ''}>
                    <td className="no">{i + 1}</td>
                    <td><b>{r.nama}</b></td>
                    <td>{r.nrp || '–'}</td>
                    <td>{r.jabatan || '–'}</td>
                    <td>{sertName(r.jenis_key)}</td>
                    <td>{r.bidang || '–'}</td>
                    <td>{r.no_sertifikat || '–'}</td>
                    <td>{r.penerbit || '–'}</td>
                    <td>{r.tgl_terbit ? fmtDate(r.tgl_terbit) : '–'}</td>
                    <td><b>{fmtDate(r.berlaku_sampai)}</b></td>
                    <td>{r.st.key === 'old' ? '–' : sisaText(r.st.days)}</td>
                    <td><span className={`pill st-${r.st.key === 'old' ? 'ok' : r.st.key}`}>{r.st.label}</span></td>
                    <td>{r.file_id ? <SertFileLink id={r.file_id} page={r.file_page || 1} /> : '–'}</td>
                    <td className="nowrap"><Link className="btn sm" href={`/admin/sertifikat/edit?id=${r.id}`}>Edit</Link> <SertDelete id={r.id} /></td>
                  </tr>
                ))}
                {!data.rows.length && (
                  <tr><td colSpan={14} className="muted" style={{ padding: 18 }}>{k.total ? 'Tidak ada sertifikat pada filter ini.' : 'Belum ada sertifikat. Klik "Tambah / upload sertifikat".'}</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="muted small">Menampilkan sertifikat terbaru per orang, jenis, dan bidang; yang lama tersimpan sebagai riwayat{data.history ? ` (${data.history})` : ''}. Segera habis bila sisa {SOON_DAYS} hari atau kurang.</p>

          <h2 className="sec">Acuan regulasi masa berlaku</h2>
          <div className="tscroll">
            <table className="gt-fit">
              <thead><tr><th className="l">Jenis sertifikat</th><th>Acuan masa berlaku</th><th className="l">Dasar</th></tr></thead>
              <tbody>
                {SERT_JENIS.filter((j) => j.key !== 'lainnya').map((j) => (
                  <tr key={j.key}><td className="l"><b>{j.short}</b><br /><span className="muted small">{j.name}</span></td><td>{j.tahun ? `${j.tahun} tahun` : 'Sesuai sertifikat'}</td><td className="l">{j.dasar}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">Yang berlaku adalah tanggal pada sertifikat. Acuan tahun dipakai hanya untuk mengisi otomatis bila sertifikat tidak mencantumkan tanggal berakhir. Pasal dan masa berlaku pada kolom dasar perlu dicocokkan dengan Ahli K3 / regulasi terbaru perusahaan Anda.</p>
        </>
      )}
    </>
  );
}
