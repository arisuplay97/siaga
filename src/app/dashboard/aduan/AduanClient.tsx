'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { COMPLAINT_TYPE_LABEL, PRIORITY_LABEL, STATUS_LABEL } from '@/types/aduan';
import { formatDateID } from '@/lib/utils';
import {
  Plus, FileDown, Image as ImageIcon, RefreshCw, Filter, Search, X, MapPin, Phone, User, ClipboardList, Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/brand/PageHeader';
import { StatusBadge, PriorityBadge } from '@/components/brand/StatusBadge';
import { EmptyState } from '@/components/brand/EmptyState';
import { useToast } from '@/components/ui/toast';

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

  const activeFilterChips = useMemo(() => {
    const chips: { key: keyof Filters; label: string }[] = [];
    if (filters.cabang) chips.push({ key: 'cabang', label: `Cabang: ${filters.cabang}` });
    if (filters.status) chips.push({ key: 'status', label: `Status: ${STATUS_LABEL[filters.status as keyof typeof STATUS_LABEL] ?? filters.status}` });
    if (filters.jenis) chips.push({ key: 'jenis', label: `Jenis: ${COMPLAINT_TYPE_LABEL[filters.jenis as keyof typeof COMPLAINT_TYPE_LABEL] ?? filters.jenis}` });
    if (filters.bulan) chips.push({ key: 'bulan', label: `Bulan: ${filters.bulan}` });
    if (filters.q) chips.push({ key: 'q', label: `Cari: "${filters.q}"` });
    return chips;
  }, [filters]);

  function clearAllFilters() {
    const p = new URLSearchParams();
    startTransition(() => router.replace(`?${p.toString()}`));
  }

  return (
    <>
      <PageHeader
        icon={<ClipboardList className="h-5 w-5" />}
        title="Aduan"
        description="CRUD aduan, update status, prioritas, foto, dan SLA dalam satu antrian terpadu."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <a href={exportUrl('csv')}><FileDown className="mr-2 h-4 w-4" />Export CSV</a>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={exportUrl('json')}><FileDown className="mr-2 h-4 w-4" />Export JSON</a>
            </Button>
            <Button size="sm" onClick={() => setOpenCreate(true)}>
              <Plus className="mr-2 h-4 w-4" /> Aduan Manual
            </Button>
          </>
        }
      />

      {/* Filter card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Filter className="h-4 w-4" /> Filter & Pencarian
          </CardTitle>
          {activeFilterChips.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Reset
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="grid gap-3 md:grid-cols-5">
            {isAdmin ? (
              <div>
                <Label className="text-xs">Cabang</Label>
                <select
                  className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus"
                  defaultValue={filters.cabang}
                  onChange={(e) => setParam('cabang', e.target.value)}
                >
                  <option value="">Semua Cabang</option>
                  {branches.map((b) => (
                    <option key={b.code} value={b.code}>{b.name}</option>
                  ))}
                </select>
              </div>
            ) : <div className="hidden md:block" />}
            <div>
              <Label className="text-xs">Status</Label>
              <select
                className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus"
                defaultValue={filters.status}
                onChange={(e) => setParam('status', e.target.value)}
              >
                <option value="">Semua Status</option>
                {Object.entries(STATUS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Jenis</Label>
              <select
                className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus"
                defaultValue={filters.jenis}
                onChange={(e) => setParam('jenis', e.target.value)}
              >
                <option value="">Semua Jenis</option>
                {Object.entries(COMPLAINT_TYPE_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Bulan</Label>
              <input
                type="month"
                className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus"
                defaultValue={filters.bulan}
                onChange={(e) => setParam('bulan', e.target.value)}
              />
            </div>
            <div className="md:col-span-1">
              <Label className="text-xs">Cari</Label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="ID / No Pelanggan / HP / Nama"
                  defaultValue={filters.q}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setParam('q', (e.target as HTMLInputElement).value);
                  }}
                />
              </div>
            </div>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {activeFilterChips.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setParam(c.key, '')}
                  className="inline-flex items-center gap-1 rounded-full border bg-card px-2.5 py-1 text-xs hover:bg-muted"
                >
                  {c.label} <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <div>
            <CardTitle className="text-base">Daftar Aduan</CardTitle>
            <p className="text-xs text-muted-foreground">{total} aduan ditemukan untuk filter saat ini.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => router.refresh()}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<ClipboardList className="h-5 w-5" />}
                title="Tidak ada aduan untuk filter ini"
                description="Coba reset filter atau tambah aduan baru secara manual."
                action={
                  <Button size="sm" onClick={() => setOpenCreate(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Buat Aduan
                  </Button>
                }
              />
            </div>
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
                  <TH className="text-right">Aksi</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((c: any) => (
                  <TR key={c.id}>
                    <TD className="font-mono text-xs font-medium">{c.ticketId}</TD>
                    <TD className="text-xs">{c.branch.code}</TD>
                    <TD>
                      <div className="font-medium">{c.customerName}</div>
                      <div className="text-xs text-muted-foreground">{c.customerPhone}</div>
                    </TD>
                    <TD className="text-xs">{COMPLAINT_TYPE_LABEL[c.complaintType as keyof typeof COMPLAINT_TYPE_LABEL]}</TD>
                    <TD><PriorityBadge priority={c.priority} /></TD>
                    <TD><StatusBadge status={c.status} /></TD>
                    <TD className="whitespace-nowrap text-xs text-muted-foreground">{formatDateID(c.receivedAt)}</TD>
                    <TD className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button size="sm" variant="outline" onClick={() => setEditing(c)}>Update</Button>
                        <Button size="sm" variant="ghost" onClick={() => setPhotoFor(c)}>
                          <ImageIcon className="mr-1 h-3 w-3" /> Foto
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t p-4 text-sm">
              <span className="text-muted-foreground">
                Halaman <strong className="text-foreground">{page}</strong> dari {totalPages} · Menampilkan {items.length} dari {total}
              </span>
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

/* ============================================================== */
/* Dialog: Create Aduan                                            */
/* ============================================================== */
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
  const { toast } = useToast();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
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
      toast({ variant: 'error', title: 'Gagal menyimpan', description: j.error ?? 'Periksa kembali isian Anda.' });
      return;
    }
    const j = await r.json();
    toast({ variant: 'success', title: 'Aduan tersimpan', description: `Tiket ${j.ticketId} berhasil dibuat.` });
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aduan Manual</DialogTitle>
          <DialogDescription>
            Catat aduan baru dari kanal manual (telepon, walk-in, atau kunjungan lapangan). Tiket akan otomatis dibuat
            dengan format <code className="rounded bg-muted px-1 py-0.5">KODECABANG-XXXXXX</code>.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-1">
            <Label>Cabang</Label>
            <select
              name="branchCode"
              className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus disabled:bg-muted"
              required
              disabled={!canPickAnyBranch}
            >
              {branches.map((b) => (<option key={b.code} value={b.code}>{b.name}</option>))}
            </select>
          </div>
          <div>
            <Label>Wilayah / Kecamatan</Label>
            <Input name="region" placeholder="Cth: Praya Tengah" />
          </div>

          <div className="md:col-span-2 grid gap-4 md:grid-cols-3">
            <div>
              <Label className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Nama Pelanggan</Label>
              <Input name="customerName" required />
            </div>
            <div>
              <Label>No Pelanggan</Label>
              <Input name="customerNumber" placeholder="opsional" />
            </div>
            <div>
              <Label className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> No HP</Label>
              <Input name="customerPhone" required placeholder="08xx atau 62xx" />
            </div>
          </div>

          <div>
            <Label>Jenis Gangguan</Label>
            <select name="complaintType" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus" required>
              {Object.entries(COMPLAINT_TYPE_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Prioritas</Label>
            <select name="priority" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus" defaultValue="SEDANG" required>
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v} ({k === 'DARURAT' ? '2 jam' : k === 'TINGGI' ? '4 jam' : k === 'SEDANG' ? '8 jam' : '24 jam'})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Label>Keterangan Aduan</Label>
            <Textarea name="description" required minLength={5} placeholder="Jelaskan keluhan pelanggan dengan singkat & jelas." />
          </div>

          <div className="md:col-span-2">
            <Label className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Lokasi Detail</Label>
            <Textarea name="locationDetail" placeholder="Cth: Jl. Pejanggik No.21, depan Masjid Al-Iman." />
          </div>
          <div className="md:col-span-2">
            <Label>Link Maps (opsional)</Label>
            <Input name="mapsLink" placeholder="https://maps.google.com/..." />
          </div>

          <div className="md:col-span-2 mt-2 flex items-center justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan Aduan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================== */
/* Dialog: Update Aduan                                            */
/* ============================================================== */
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
  const { toast } = useToast();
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
      toast({ variant: 'success', title: 'Aduan diperbarui', description: `Tiket ${complaint.ticketId} berhasil disimpan.` });
      onSaved();
      onClose();
    } else {
      toast({ variant: 'error', title: 'Gagal memperbarui', description: 'Coba lagi beberapa saat.' });
    }
  }

  return (
    <Dialog open={!!complaint} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-mono text-base">{complaint.ticketId}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            <span className="text-xs text-muted-foreground">SLA {complaint.slaHours} jam</span>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Status</Label>
            <select name="status" defaultValue={complaint.status} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus">
              {Object.entries(STATUS_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Prioritas</Label>
            <select name="priority" defaultValue={complaint.priority} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </div>
          <div>
            <Label>Unit / Petugas</Label>
            <Input name="assignedUnit" defaultValue={complaint.assignedUnit ?? ''} placeholder="Cth: Tim Distribusi A" />
          </div>
          <div>
            <Label>Catatan Tindak Lanjut</Label>
            <Textarea name="followUpNote" defaultValue={complaint.followUpNote ?? ''} placeholder="Cth: Pipa pecah ø2 inch, penggantian selesai." />
          </div>
          <div className="flex items-center justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan Perubahan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================== */
/* Dialog: Upload Photo                                             */
/* ============================================================== */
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
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const { toast } = useToast();
  if (!complaint) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) {
      toast({ variant: 'warn', title: 'Belum ada foto', description: 'Pilih atau seret file foto terlebih dahulu.' });
      return;
    }
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    fd.set('file', file);
    const r = await fetch(`/api/dokumentasi/${complaint.ticketId}`, { method: 'POST', body: fd });
    setSubmitting(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      toast({ variant: 'error', title: 'Upload gagal', description: j.error ?? 'Pastikan storage Drive aktif.' });
      return;
    }
    toast({ variant: 'success', title: 'Foto diunggah', description: 'Dokumentasi berhasil disimpan.' });
    onSaved();
    onClose();
  }

  const activePhotos: any[] = complaint.photos ?? [];

  return (
    <Dialog open={!!complaint} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-mono text-base">Dokumentasi · {complaint.ticketId}</DialogTitle>
          <DialogDescription>
            Foto Selesai bersifat single-active per aduan. Mengunggah Foto Selesai baru akan menonaktifkan yang lama.
          </DialogDescription>
        </DialogHeader>

        {activePhotos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {activePhotos.map((p: any) => (
              // eslint-disable-next-line @next/next/no-img-element
              <a key={p.id} href={p.fileUrl} target="_blank" rel="noreferrer" className="group block">
                <div className="overflow-hidden rounded-lg border">
                  <img src={p.mediaUrl ?? p.fileUrl} alt={p.photoType} className="h-24 w-full object-cover transition-transform group-hover:scale-105" />
                </div>
                <p className="mt-1 truncate text-center text-[10px] text-muted-foreground">{p.photoType}</p>
              </a>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3 border-t pt-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Jenis Foto</Label>
              <select name="photoType" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm ring-focus" required>
                <option value="FOTO_PROSES">Foto Proses</option>
                <option value="FOTO_SELESAI">Foto Selesai (single active)</option>
                <option value="FOTO_SEBELUM">Foto Sebelum</option>
                <option value="FOTO_METER_LOKASI">Foto Meter / Lokasi</option>
                <option value="FOTO_LAINNYA">Lainnya</option>
              </select>
            </div>
            <div>
              <Label>Caption</Label>
              <Input name="caption" placeholder="opsional" />
            </div>
          </div>

          <div>
            <Label>File Foto</Label>
            <label
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault(); setDrag(false);
                const f = e.dataTransfer.files?.[0];
                if (f) setFile(f);
              }}
              className={`mt-1 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors ${drag ? 'border-primary bg-primary/5' : 'hover:bg-muted'}`}
            >
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <ImageIcon className="h-6 w-6 text-muted-foreground" />
              {file ? (
                <p className="text-sm font-medium">{file.name} <span className="text-xs text-muted-foreground">({Math.round(file.size / 1024)} KB)</span></p>
              ) : (
                <>
                  <p className="text-sm font-medium">Klik atau seret foto ke sini</p>
                  <p className="text-xs text-muted-foreground">JPG / PNG · maks. 10 MB</p>
                </>
              )}
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Tutup</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Mengunggah…' : 'Upload Foto'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
