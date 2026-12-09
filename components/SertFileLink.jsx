'use client';

import { useState } from 'react';
import { fetchSertUrl } from '@/lib/sertClient';

// Buka file sertifikat (PDF atau gambar) di tab baru; file diambil per potongan.
export default function SertFileLink({ id, page = 1, label = 'Lihat' }) {
  const [busy, setBusy] = useState(false);
  async function open() {
    const w = window.open('', '_blank');
    setBusy(true);
    try {
      const url = await fetchSertUrl(id);
      const dest = `${url}#page=${page}`;
      if (w) w.location.href = dest; else window.location.href = dest;
    } catch (e) {
      if (w) w.close();
      alert(e.message);
    }
    setBusy(false);
  }
  return <button type="button" className="btn sm" disabled={busy} onClick={open}>{busy ? '…' : label}</button>;
}
