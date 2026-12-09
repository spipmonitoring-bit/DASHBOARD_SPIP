import { db } from './db';
import { jakartaToday } from './format';
import { SERT_BY_KEY, clean, sertStatus } from './sertShared';

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
export const sertParams = (sp = {}) => ({
  st: ['ok', 'soon', 'exp', 'old'].includes(one(sp.st)) ? one(sp.st) : '',
  j: SERT_BY_KEY[one(sp.j)] ? one(sp.j) : '',
  q: one(sp.q).trim().slice(0, 60),
  v: one(sp.v) === 'permit' ? 'permit' : 'sert',
});

// Semua sertifikat. Per orang + jenis + bidang, yang berlaku_sampai terbaru berstatus terkini; yang lama ditandai "Diperbarui" (old).
export const PERMIT_KEY = 'internal';
export async function loadSertifikat({ st = '', j = '', q = '', v = 'sert', all = false } = {}) {
  const rows = await db().query(
    `SELECT id, person_key, nama, nrp, jabatan, jenis_key, bidang, no_sertifikat, penerbit, tgl_terbit::text AS tgl_terbit,
            berlaku_sampai::text AS berlaku_sampai, catatan, file_id, file_page,
            (row_number() OVER (PARTITION BY person_key, jenis_key, bidang ORDER BY berlaku_sampai DESC, id DESC)) AS rn
       FROM sertifikat_ahli ORDER BY berlaku_sampai ASC, nama`);
  const today = jakartaToday();
  // Permit keahlian terbit otomatis untuk pemegang sertifikat BNSP (dan permit lama bertipe internal), berlaku selama sertifikatnya berlaku.
  const isPermit = (r) => r.jenis_key === 'bnsp' || r.jenis_key === PERMIT_KEY;
  const inGroup = (r) => (v === 'all' ? true : v === 'permit' ? isPermit(r) : r.jenis_key !== PERMIT_KEY);
  const list = rows.filter(inGroup).map((r) => ({ ...r, rn: Number(r.rn), latest: Number(r.rn) === 1, st: Number(r.rn) === 1 ? sertStatus(r.berlaku_sampai, today) : { key: 'old', label: 'Diperbarui', days: null } }));
  const kpi = { total: 0, ok: 0, soon: 0, exp: 0, orang: 0, orangExp: 0 };
  const people = new Set(); const peopleExp = new Set();
  list.filter((r) => r.latest).forEach((r) => {
    kpi.total += 1; kpi[r.st.key] += 1; people.add(r.person_key);
    if (r.st.key === 'exp') peopleExp.add(r.person_key);
  });
  kpi.orang = people.size; kpi.orangExp = peopleExp.size;
  const terms = clean(q).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  let out = list.filter((r) => (!j || r.jenis_key === j) && (!st || r.st.key === st)
    && terms.every((t) => `${r.nama} ${r.jabatan} ${r.bidang} ${r.no_sertifikat} ${r.penerbit}`.toLowerCase().includes(t)));
  if (!st && !all) out = out.filter((r) => r.latest || terms.length || j);
  const nPermit = rows.filter((r) => isPermit(r) && Number(r.rn) === 1).length;
  const nSert = rows.filter((r) => r.jenis_key !== PERMIT_KEY && Number(r.rn) === 1).length;
  return { rows: out, kpi, nPermit, nSert, today, history: list.length - kpi.total };
}

export async function loadSertById(id) {
  const rows = await db().query(
    `SELECT id, nama, nrp, jabatan, jenis_key, bidang, no_sertifikat, penerbit, tgl_terbit::text AS tgl_terbit,
            berlaku_sampai::text AS berlaku_sampai, catatan, file_id, file_page FROM sertifikat_ahli WHERE id = $1`, [id]);
  return rows[0] || null;
}
