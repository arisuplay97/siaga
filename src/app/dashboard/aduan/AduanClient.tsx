'use client';
import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import { Plus, FileDown, Image as ImageIcon, RefreshCw } from 'lucide-react';

type Branch = { id: string; code: string; name: string };
type Filters = { cabang: string; status: string; jenis: string; bulan: string; q: string };

export function AduanClient({
  role,
  branches,
  filters,
  items,
  total,
  page,
  take,
}: {
  role: string;
  branches: Branch[];
  filters: Filters;
  items: any[];
  total: number;
  page: number;
  take: number;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [, startTransition] = useTransition();
  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [photoFor, setPhotoFor] = useState<any | null>(null);

  const isAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN_PUSAT';
  const totalPages = Math.max(1, Math.ceil(total / take));

  function setParam(name: string, value: string) {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(name, value);
    else p.delete(name);
    p.delete('page');
    startTransition(() => router.replace(`?${p.toString()}`));
  }
  function goPage(n: number) {
    const p = new URLSearchParams(sp.toString());
    p.set('page', String(n));
    startTransition(() => router.replace(`?${p.toString()}`));
  }
  function exportUrl(kind: 'csv' | 'json') {
    const p = new URLSearchParams(sp.toString());
    p.set('format', kind);
    return `/api/aduan/export?${p.toString()}`;
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Aduan</h1>
          <p className="text-sm text-muted-foreground">CRUD aduan, update status, prioritas, foto, dan SLA.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={exportUrl('csv')}><FileDown className="mr-2 h-4 w-4" />CSV</a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={exportUrl('json')}><FileDown className="mr-2 h-4 w-4" />JSON</a>
          </Button>
          <Button size="sm" onClick={() => setOpenCreate(true)}>
            <Plus className="mr-2 h-4 w-4" /> Aduan Manual
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-5">
            {isAdmin && (
              <div>
                <Label>Cabang</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                  defaultValue={filters.cabang}
                  onChange={(e) => setParam('cabang', e.target.value)}
                >
                  <option value="">Semua Cabang</option>
                  {branches.map((b) => (
                    <option key={b.code} value={b.code}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <Label>Status</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                defaultValue={filters.status}
                onChange={(e) => setParam('status', e.target.value)}
              >
                <option value="">Semua Status</option>
                {Object.entries(STATUS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <Label>Jenis</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                defaultValue={filters.jenis}
                onChange={(e) => setParam('jenis', e.target.value)}
              >
                <option value="">Semua Jenis</option>
                {Object.entries(COMPLAINT_TYPE_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <Label>Bulan</Label>
              <input
                type="month"
                className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"
                defaultValue={filters.bulan}
                onChange={(e) => setParam('bulan', e.target.value)}
              />
            </div>
            <div>
              <Label>Cari</Label>
              <Input
                placeholder="ID / No Pelanggan / HP / Nama"
                defaultValue={filters.q}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setParam('q', (e.target as HTMLInputElement).value);
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Daftar Aduan ({total})</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada aduan untuk filter ini.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Tiket</TH>
                  <TH>Cabang</TH>
                  <TH>Pelanggan</TH>
                  <TH>Jenis</TH>
                  <TH>Prioritas</TH>
                  <TH>Status</TH>
                  <TH>Masuk</TH>
                  <TH>Aksi</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((c: any) => (
                  <TR key={c.id}>
                    <TD className="font-mono text-xs">{c.ticketId}</TD>
                    <TD>{c.branch.code}</TD>
                    <TD>
                      <div className="font-medium">{c.customerName}</div>
                      <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                    </TD>
                    <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType as keyof typeof COMPLAINT_TYPE_LABEL]}</TD>
                    <TD>
                      <Badge variant={c.priority === 'DARURAT' ? 'destructive' : c.priority === 'TINGGI' ? 'warn' : 'muted'}>
                        {PRIORITY_LABEL[c.priority as keyof typeof PRIORITY_LABEL]}
                      </Badge>
                    </TD>
                    <TD>
                      <Badge variant={c.status === 'SELESAI' ? 'success' : c.status === 'BATAL' ? 'muted' : 'info'}>
                        {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
                      </Badge>
                    </TD>
                    <TD className="text-xs text-muted-foreground">{formatDateID(c.receivedAt)}</TD>
                    <TD className="space-x-1">
                      <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Update</Button>
                      <Button size="sm" variant="ghost" onClick={() => setPhotoFor(c)}>
                        <ImageIcon className="mr-1 h-3 w-3" /> Foto
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Halaman {page} dari {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => goPage(page - 1)}>Sebelumnya</Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => goPage(page + 1)}>Berikutnya</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <CreateAduanDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        branches={branches}
        canPickAnyBranch={isAdmin}
        onCreated={() => router.refresh()}
      />
      <UpdateAduanDialog
        complaint={editing}
        onClose={() => setEditing(null)}
        onSaved={() => router.refresh()}
      />
      <UploadPhotoDialog
        complaint={photoFor}
        onClose={() => setPhotoFor(null)}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function CreateAduanDialog({
  open,
  onOpenChange,
  branches,
  canPickAnyBranch,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  branches: Branch[];
  canPickAnyBranch: boolean;
  onCreated: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    const r = await fetch('/api/aduan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErr(j.error ?? 'Gagal menyimpan aduan.');
      return;
    }
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Input Aduan Manual</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-1">
            <Label>Cabang</Label>
            <select name="branchCode" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" required disabled={!canPickAnyBranch}>
              {branches.map((b) => (<option key={b.code} value={b.code}>{b.name}</option>))}
            </select>
          </div>
          <div>
            <Label>Wilayah / Kecamatan</Label>
            <Input name="region" />
          </div>
          <div>
            <Label>No Pelanggan</Label>
            <Input name="customerNumber" />
          </div>
          <div>
            <Label>Nama Pelanggan</Label>
            <Input name="customerName" required />
          </div>
          <div>
            <Label>No HP</Label>
            <Input name="customerPhone" required placeholder="08xx atau 62xx" />
          </div>
          <div>
            <Label>Jenis Gangguan</Label>
            <select name="complaintType" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" required>
              {Object.entries(COMPLAINT_TYPE_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Prioritas</Label>
            <select name="priority" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="SEDANG" required>
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div className="md:col-span-2">
            <Label>Keterangan Aduan</Label>
            <Textarea name="description" required minLength={5} />
          </div>
          <div className="md:col-span-2">
            <Label>Lokasi Detail</Label>
            <Textarea name="locationDetail" />
          </div>
          <div className="md:col-span-2">
            <Label>Link Maps (opsional)</Label>
            <Input name="mapsLink" placeholder="https://maps.google.com/..." />
          </div>
          {err && <p className="md:col-span-2 text-sm text-destructive">{err}</p>}
          <div className="md:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan...' : 'Simpan Aduan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UpdateAduanDialog({
  complaint,
  onClose,
  onSaved,
}: {
  complaint: any | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  if (!complaint) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload = Object.fromEntries(fd.entries());
    const r = await fetch(`/api/aduan/${complaint.ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (r.ok) {
      onSaved();
      onClose();
    }
  }

  return (
    <Dialog open={!!complaint} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Aduan {complaint.ticketId}</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Status</Label>
            <select name="status" defaultValue={complaint.status} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm">
              {Object.entries(STATUS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Prioritas</Label>
            <select name="priority" defaultValue={complaint.priority} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Unit / Petugas</Label>
            <Input name="assignedUnit" defaultValue={complaint.assignedUnit ?? ''} />
          </div>
          <div>
            <Label>Catatan Tindak Lanjut</Label>
            <Textarea name="followUpNote" defaultValue={complaint.followUpNote ?? ''} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UploadPhotoDialog({
  complaint,
  onClose,
  onSaved,
}: {
  complaint: any | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!complaint) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const fd = new FormData(e.currentTarget);
    const r = await fetch(`/api/dokumentasi/${complaint.ticketId}`, { method: 'POST', body: fd });
    setSubmitting(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErr(j.error ?? 'Gagal upload foto. Pastikan storage Google Drive sudah dikonfigurasi.');
      return;
    }
    onSaved();
    onClose();
  }

  const activePhotos: any[] = complaint.photos ?? [];

  return (
    <Dialog open={!!complaint} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Foto {complaint.ticketId}</DialogTitle>
        </DialogHeader>
        {activePhotos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {activePhotos.map((p: any) => (
              // eslint-disable-next-line @next/next/no-img-element
              <a key={p.id} href={p.fileUrl} target="_blank" rel="noreferrer" className="block">
                <img src={p.mediaUrl ?? p.fileUrl} alt={p.photoType} className="h-24 w-full rounded border object-cover" />
                <p className="mt-1 text-center text-[10px] text-muted-foreground">{p.photoType}</p>
              </a>
            ))}
          </div>
        )}
        <form onSubmit={onSubmit} className="space-y-3 border-t pt-3">
          <div>
            <Label>Jenis Foto</Label>
            <select name="photoType" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" required>
              <option value="FOTO_PROSES">FOTO_PROSES</option>
              <option value="FOTO_SELESAI">FOTO_SELESAI</option>
              <option value="FOTO_SEBELUM">FOTO_SEBELUM</option>
              <option value="FOTO_METER_LOKASI">FOTO_METER_LOKASI</option>
              <option value="FOTO_LAINNYA">FOTO_LAINNYA</option>
            </select>
          </div>
          <div>
            <Label>Caption</Label>
            <Input name="caption" />
          </div>
          <div>
            <Label>File Foto (JPEG/PNG)</Label>
            <input name="file" type="file" accept="image/*" required className="mt-1 block w-full text-sm" />
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Tutup</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Mengunggah...' : 'Upload'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
