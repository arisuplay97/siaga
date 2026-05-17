'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { PageHeader } from '@/components/brand/PageHeader';
import { EmptyState } from '@/components/brand/EmptyState';
import { Megaphone, Plus, Pencil, Trash2, CalendarRange, Clock } from 'lucide-react';
import { formatDateID } from '@/lib/utils';

type Announcement = {
  id: string;
  title: string;
  content: string;
  status: 'DRAFT' | 'AKTIF' | 'SELESAI';
  startAt: string | null;
  endAt: string | null;
  repeatHours: number | null;
  createdAt: string;
};

const STATUS_BADGE: Record<Announcement['status'], string> = {
  DRAFT:   'bg-muted text-muted-foreground ring-border',
  AKTIF:   'bg-emerald-50 text-emerald-700 ring-emerald-200',
  SELESAI: 'bg-slate-50 text-slate-700 ring-slate-200',
};

export function PengumumanClient({ items }: { items: Announcement[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);

  async function remove(a: Announcement) {
    if (!confirm(`Hapus pengumuman "${a.title}"?`)) return;
    const r = await fetch(`/api/announcements/${a.id}`, { method: 'DELETE' });
    if (!r.ok) {
      toast({ variant: 'error', title: 'Gagal menghapus' });
      return;
    }
    toast({ variant: 'success', title: 'Pengumuman dihapus' });
    router.refresh();
  }

  return (
    <>
      <PageHeader
        icon={<Megaphone className="h-5 w-5" />}
        title="Pengumuman"
        description="Buat pengumuman gangguan/jadwal pemeliharaan untuk ditampilkan kepada pelanggan dan tim."
        actions={
          <Button size="sm" onClick={() => setOpenCreate(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Pengumuman Baru
          </Button>
        }
      />

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="Belum ada pengumuman"
              description="Pengumuman aktif tampil di menu admin WhatsApp dan dashboard."
              action={
                <Button size="sm" onClick={() => setOpenCreate(true)}>
                  <Plus className="mr-1.5 h-4 w-4" /> Buat Pengumuman
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {items.map((a) => (
            <Card key={a.id} className="transition-shadow hover:shadow-card">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-snug">{a.title}</CardTitle>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${STATUS_BADGE[a.status]}`}>
                    {a.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Dibuat {formatDateID(a.createdAt)}
                </p>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-4 whitespace-pre-wrap text-sm">{a.content}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {a.startAt && (
                    <span className="inline-flex items-center gap-1"><CalendarRange className="h-3 w-3" />Mulai {formatDateID(a.startAt)}</span>
                  )}
                  {a.endAt && (
                    <span className="inline-flex items-center gap-1"><CalendarRange className="h-3 w-3" />Berakhir {formatDateID(a.endAt)}</span>
                  )}
                  {a.repeatHours ? (
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />Ulang setiap {a.repeatHours}j</span>
                  ) : null}
                </div>
                <div className="mt-4 flex items-center gap-2 border-t pt-3">
                  <Button size="sm" variant="outline" onClick={() => setEditing(a)}>
                    <Pencil className="mr-1 h-3 w-3" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => remove(a)}>
                    <Trash2 className="mr-1 h-3 w-3" /> Hapus
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateAnnouncement open={openCreate} onOpenChange={setOpenCreate} onSaved={() => router.refresh()} />
      <EditAnnouncement item={editing} onClose={() => setEditing(null)} onSaved={() => router.refresh()} />
    </>
  );
}

function CreateAnnouncement({
  open, onOpenChange, onSaved,
}: { open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void }) {
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.startAt = payload.startAt ? new Date(payload.startAt).toISOString() : null;
    payload.endAt = payload.endAt ? new Date(payload.endAt).toISOString() : null;
    if (!payload.repeatHours) delete payload.repeatHours;
    const r = await fetch('/api/announcements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setSubmitting(false);
    if (!r.ok) { toast({ variant: 'error', title: 'Gagal menyimpan' }); return; }
    toast({ variant: 'success', title: 'Pengumuman dibuat' });
    onSaved();
    onOpenChange(false);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pengumuman Baru</DialogTitle>
          <DialogDescription>Pengumuman dengan status AKTIF akan tampil otomatis di menu Admin WhatsApp.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Judul</Label>
            <Input name="title" required minLength={2} placeholder="Cth: Pemeliharaan Pipa Distribusi" />
          </div>
          <div>
            <Label>Isi Pengumuman</Label>
            <Textarea name="content" required minLength={2} rows={4} placeholder="Jelaskan area, durasi, dan dampak pemeliharaan." />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <Label>Mulai</Label>
              <Input type="datetime-local" name="startAt" />
            </div>
            <div>
              <Label>Berakhir</Label>
              <Input type="datetime-local" name="endAt" />
            </div>
            <div>
              <Label>Ulang setiap (jam)</Label>
              <Input type="number" min={0} max={168} name="repeatHours" placeholder="opsional" />
            </div>
          </div>
          <div>
            <Label>Status</Label>
            <select name="status" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" defaultValue="DRAFT">
              <option value="DRAFT">DRAFT</option>
              <option value="AKTIF">AKTIF</option>
              <option value="SELESAI">SELESAI</option>
            </select>
          </div>
          <div className="flex items-center justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditAnnouncement({
  item, onClose, onSaved,
}: { item: Announcement | null; onClose: () => void; onSaved: () => void }) {
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  if (!item) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.startAt = payload.startAt ? new Date(payload.startAt).toISOString() : null;
    payload.endAt = payload.endAt ? new Date(payload.endAt).toISOString() : null;
    if (payload.repeatHours === '' || payload.repeatHours == null) payload.repeatHours = null;
    const r = await fetch(`/api/announcements/${item!.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    setSubmitting(false);
    if (!r.ok) { toast({ variant: 'error', title: 'Gagal memperbarui' }); return; }
    toast({ variant: 'success', title: 'Pengumuman diperbarui' });
    onSaved();
    onClose();
  }

  function toLocal(value: string | null) {
    if (!value) return '';
    const d = new Date(value);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  return (
    <Dialog open={!!item} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Pengumuman</DialogTitle>
          <DialogDescription>{item.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Judul</Label>
            <Input name="title" defaultValue={item.title} required minLength={2} />
          </div>
          <div>
            <Label>Isi Pengumuman</Label>
            <Textarea name="content" defaultValue={item.content} required rows={4} />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <Label>Mulai</Label>
              <Input type="datetime-local" name="startAt" defaultValue={toLocal(item.startAt)} />
            </div>
            <div>
              <Label>Berakhir</Label>
              <Input type="datetime-local" name="endAt" defaultValue={toLocal(item.endAt)} />
            </div>
            <div>
              <Label>Ulang (jam)</Label>
              <Input type="number" min={0} max={168} name="repeatHours" defaultValue={item.repeatHours ?? ''} />
            </div>
          </div>
          <div>
            <Label>Status</Label>
            <select name="status" defaultValue={item.status} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="DRAFT">DRAFT</option>
              <option value="AKTIF">AKTIF</option>
              <option value="SELESAI">SELESAI</option>
            </select>
          </div>
          <div className="flex items-center justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
