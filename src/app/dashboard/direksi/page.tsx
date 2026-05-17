import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { buildRingkasan } from '@/lib/insight';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/dashboard/StatCard';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { TiaraChat } from './TiaraChat';
import { PageHeader } from '@/components/brand/PageHeader';
import { Crown, Activity, AlertTriangle, CheckCircle2, Clock, Sparkles, Building2 } from 'lucide-react';
import { EmptyState } from '@/components/brand/EmptyState';
import { StatusBadge, PriorityBadge } from '@/components/brand/StatusBadge';

export const dynamic = 'force-dynamic';

export default async function DireksiPage() {
  const session = await getServerSession(authOptions);
  const role = (session!.user as any).role as string;
  if (!['SUPER_ADMIN', 'ADMIN_PUSAT', 'DIREKSI'].includes(role)) redirect('/dashboard');

  const r = await buildRingkasan();
  const periode = new Date(r.periode.dariISO).toLocaleDateString('id-ID', { dateStyle: 'long' });
  return (
    <>
      <PageHeader
        icon={<Crown className="h-5 w-5" />}
        title="Executive Insight"
        description={`Indikator kinerja layanan SIAGA TIARA · ${periode} – sekarang`}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Aduan" value={r.totals.totalAduan} icon={Activity} />
        <StatCard label="Aduan Aktif" value={r.totals.aktif} icon={Clock} tone="warn" />
        <StatCard label="Aktif Lewat SLA" value={r.totals.aktifLewatSla} icon={AlertTriangle} tone="danger" />
        <StatCard label="Selesai Telat SLA" value={r.totals.selesaiTerlambatSla} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <KPICard
          label="Efektivitas Penyelesaian"
          percent={r.efektivitas.persenSelesai}
          subline={`${r.totals.selesai} dari ${r.totals.totalAduan} aduan diselesaikan.`}
          tone="success"
        />
        <KPICard
          label="Efektivitas SLA"
          percent={r.efektivitas.persenSlaTepat}
          subline="Selesai 100% bukan berarti SLA 100%. Indikator ini melihat ketepatan waktu."
          tone="primary"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" /> Cabang Perlu Perhatian
          </CardTitle>
          <CardDescription>
            Skor = total + aktif·2 + lewat SLA·4 + selesai telat·2 + ditunda·2 + tinggi/darurat·2.
            Indikator ini bersifat evaluasi manajemen, bukan keputusan personalia.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH>Cabang</TH>
                <TH className="text-right">Total</TH>
                <TH className="text-right">Aktif</TH>
                <TH className="text-right">Lewat SLA</TH>
                <TH className="text-right">Selesai Telat</TH>
                <TH className="text-right">Skor</TH>
              </TR>
            </THead>
            <TBody>
              {r.perCabang.slice(0, 10).map((c) => (
                <TR key={c.branchCode}>
                  <TD className="font-medium">{c.branchName} <span className="text-xs text-muted-foreground">({c.branchCode})</span></TD>
                  <TD className="text-right">{c.total}</TD>
                  <TD className="text-right">{c.aktif}</TD>
                  <TD className="text-right">{c.aktifLewatSla}</TD>
                  <TD className="text-right">{c.selesaiTerlambatSla}</TD>
                  <TD className="text-right">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                      c.score >= 20 ? 'bg-rose-50 text-rose-700 ring-rose-200'
                      : c.score >= 10 ? 'bg-amber-50 text-amber-700 ring-amber-200'
                      : 'bg-muted text-muted-foreground ring-border'
                    }`}>
                      {c.score}
                    </span>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-500" /> Aduan Lewat / Telat SLA
          </CardTitle>
          <CardDescription>Hanya tampil di dashboard internal &amp; Tiara AI.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {r.daftarLewatSla.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Tidak ada keterlambatan SLA" description="Layanan dalam kondisi sehat saat ini." />
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Tiket</TH>
                  <TH>Cabang</TH>
                  <TH>Pelanggan</TH>
                  <TH>Status</TH>
                  <TH>Prioritas</TH>
                  <TH className="text-right">Telat (jam)</TH>
                </TR>
              </THead>
              <TBody>
                {r.daftarLewatSla.map((d) => (
                  <TR key={d.ticketId}>
                    <TD className="font-mono text-xs">{d.ticketId}</TD>
                    <TD>{d.branchCode}</TD>
                    <TD>{d.customerName}</TD>
                    <TD><StatusBadge status={d.status} /></TD>
                    <TD><PriorityBadge priority={d.priority} /></TD>
                    <TD className="text-right font-medium text-rose-600">{d.overdueHours}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> Tanya Tiara AI</CardTitle>
          <CardDescription>
            Sesi conversational. Anda bisa bertanya berkali-kali. Ketik <em>selesai</em> untuk menutup, atau <em>lanjut</em> bila jawaban dipotong.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TiaraChat />
        </CardContent>
      </Card>
    </>
  );
}

function KPICard({
  label,
  percent,
  subline,
  tone,
}: {
  label: string;
  percent: number;
  subline: string;
  tone: 'success' | 'primary';
}) {
  const color = tone === 'success' ? 'bg-emerald-500' : 'bg-primary';
  const text = tone === 'success' ? 'text-emerald-600' : 'text-primary';
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-2">
          <p className={`font-display text-4xl font-bold ${text}`}>{percent}%</p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{subline}</p>
      </CardContent>
    </Card>
  );
}
