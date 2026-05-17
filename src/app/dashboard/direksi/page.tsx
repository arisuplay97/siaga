import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { buildRingkasan } from '@/lib/insight';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { Badge } from '@/components/ui/badge';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { TiaraChat } from './TiaraChat';

export const dynamic = 'force-dynamic';

export default async function DireksiPage() {
  const session = await getServerSession(authOptions);
  const role = (session!.user as any).role as string;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'].includes(role)) redirect('/dashboard');

  const r = await buildRingkasan();
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">Executive Insight Direksi</h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan layanan SIAGA TIARA · {new Date(r.periode.dariISO).toLocaleDateString('id-ID', { dateStyle: 'long' })} – sekarang
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <StatCard label="Total Aduan" value={r.totals.totalAduan} />
        <StatCard label="Aduan Aktif" value={r.totals.aktif} tone="warn" />
        <StatCard label="Aktif Lewat SLA" value={r.totals.aktifLewatSla} tone="danger" />
        <StatCard label="Selesai Telat SLA" value={r.totals.selesaiTerlambatSla} tone="danger" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Efektivitas Penyelesaian</CardTitle>
            <CardDescription>Selesai / total aduan.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{r.efektivitas.persenSelesai}%</p>
            <p className="text-sm text-muted-foreground">{r.totals.selesai} dari {r.totals.totalAduan} aduan.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Efektivitas SLA</CardTitle>
            <CardDescription>Selesai tepat waktu / total selesai.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{r.efektivitas.persenSlaTepat}%</p>
            <p className="text-sm text-muted-foreground">
              Selesai 100% bukan berarti SLA 100%. Lihat keterlambatan di tabel berikut.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cabang Perlu Perhatian</CardTitle>
          <CardDescription>
            Skor = total + aktif·2 + lewat SLA·4 + selesai telat·2 + ditunda·2 + tinggi/darurat·2.
            Dipakai sebagai indikator evaluasi manajemen, bukan keputusan personalia.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Cabang</TH>
                <TH>Total</TH>
                <TH>Aktif</TH>
                <TH>Lewat SLA</TH>
                <TH>Selesai Telat</TH>
                <TH>Skor</TH>
              </TR>
            </THead>
            <TBody>
              {r.perCabang.slice(0, 10).map((c) => (
                <TR key={c.branchCode}>
                  <TD>{c.branchName}</TD>
                  <TD>{c.total}</TD>
                  <TD>{c.aktif}</TD>
                  <TD>{c.aktifLewatSla}</TD>
                  <TD>{c.selesaiTerlambatSla}</TD>
                  <TD><Badge variant={c.score >= 20 ? 'destructive' : c.score >= 10 ? 'warn' : 'muted'}>{c.score}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aduan Lewat / Telat SLA</CardTitle>
          <CardDescription>Hanya tampil di dashboard internal & Tiara AI.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Tiket</TH>
                <TH>Cabang</TH>
                <TH>Pelanggan</TH>
                <TH>Status</TH>
                <TH>Prioritas</TH>
                <TH>Telat (jam)</TH>
              </TR>
            </THead>
            <TBody>
              {r.daftarLewatSla.length === 0 ? (
                <TR><TD className="text-center text-sm text-muted-foreground" colSpan={6}>Tidak ada keterlambatan SLA.</TD></TR>
              ) : (
                r.daftarLewatSla.map((d) => (
                  <TR key={d.ticketId}>
                    <TD className="font-mono text-xs">{d.ticketId}</TD>
                    <TD>{d.branchCode}</TD>
                    <TD>{d.customerName}</TD>
                    <TD>{d.status}</TD>
                    <TD>{d.priority}</TD>
                    <TD>{d.overdueHours}</TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tanya Tiara AI</CardTitle>
          <CardDescription>
            Sesi conversational. Direksi bisa bertanya berkali-kali. Ketik <em>selesai</em> untuk menutup, atau <em>lanjut</em> bila jawaban dipotong.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TiaraChat />
        </CardContent>
      </Card>
    </>
  );
}
