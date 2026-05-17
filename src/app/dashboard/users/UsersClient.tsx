'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar } from '@/components/ui/avatar';
import { useToast } from '@/components/ui/toast';
import { PageHeader } from '@/components/brand/PageHeader';
import { EmptyState } from '@/components/brand/EmptyState';
import { Users, Plus, Pencil, Trash2, Search, ShieldCheck } from 'lucide-react';

type Branch = { code: string; name: string };
type UserRow = {
  id: string;
  name: string;
  username: string;
  phone: string | null;
  role: 'SUPER_ADMIN' | 'ADMIN_PUSAT' | 'CABANG' | 'PETUGAS' | 'DIREKSI';
  branchCode: string | null;
  branchName: string | null;
  isActive: boolean;
  createdAt: string;
};

const ROLE_LABEL: Record<UserRow['role'], string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_PUSAT: 'Admin Pusat',
  CABANG: 'Kepala Cabang',
  PETUGAS: 'Petugas',
  DIREKSI: 'Direksi',
};

const ROLE_BADGE: Record<UserRow['role'], string> = {
  SUPER_ADMIN: 'bg-rose-50 text-rose-700 ring-rose-200',
  ADMIN_PUSAT: 'bg-primary/10 text-primary ring-primary/20',
  CABANG:      'bg-sky-50 text-sky-700 ring-sky-200',
  PETUGAS:     'bg-amber-50 text-amber-700 ring-amber-200',
  DIREKSI:     'bg-violet-50 text-violet-700 ring-violet-200',
};

export function UsersClient({
  users,
  branches,
  currentUserId,
  currentRole,
}: {
  users: UserRow[];
  branches: Branch[];
  currentUserId: string;
  currentRole: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (branchFilter && u.branchCode !== branchFilter) return false;
      if (q) {
        const t = q.toLowerCase();
        if (
          !u.name.toLowerCase().includes(t) &&
          !u.username.toLowerCase().includes(t) &&
          !(u.phone ?? '').includes(t)
        ) return false;
      }
      return true;
    });
  }, [users, q, roleFilter, branchFilter]);

  async function deactivate(u: UserRow) {
    if (u.id === currentUserId) {
      toast({ variant: 'warn', title: 'Tidak bisa menonaktifkan diri sendiri' });
      return;
    }
    if (!confirm(`Nonaktifkan akun ${u.username}?`)) return;
    const r = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
    if (!r.ok) {
      toast({ variant: 'error', title: 'Gagal menonaktifkan' });
      return;
    }
    toast({ variant: 'success', title: 'Akun dinonaktifkan', description: `Pengguna ${u.username} kini nonaktif.` });
    router.refresh();
  }

  return (
    <>
      <PageHeader
        icon={<Users className="h-5 w-5" />}
        title="Pengguna"
        description="Kelola akun super admin, admin pusat, kepala cabang, petugas, dan direksi."
        actions={
          <Button onClick={() => setOpenCreate(true)} size="sm">
            <Plus className="mr-1.5 h-4 w-4" /> Tambah Pengguna
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 border-b md:flex-row md:items-center md:justify-between">
          <div className="flex w-full flex-1 flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Cari nama, username, atau no HP…"
                className="pl-8"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="h-10 rounded-lg border bg-background px-3 text-sm md:w-44"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">Semua Peran</option>
              {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select
              className="h-10 rounded-lg border bg-background px-3 text-sm md:w-56"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
            >
              <option value="">Semua Cabang</option>
              {branches.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>
          </div>
          <div className="text-xs text-muted-foreground">{filtered.length} dari {users.length} pengguna</div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="Belum ada pengguna yang cocok"
                description="Coba ubah filter atau tambahkan pengguna baru."
              />
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Nama</TH>
                  <TH>Peran</TH>
                  <TH>Cabang</TH>
                  <TH>Kontak</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Aksi</TH>
                </TR>
              </THead>
              <TBody>
                {filtered.map((u) => (
                  <TR key={u.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} size={36} />
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-xs text-muted-foreground">@{u.username}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${ROLE_BADGE[u.role]}`}>
                        {ROLE_LABEL[u.role]}
                      </span>
                    </TD>
                    <TD className="text-xs">
                      {u.branchName ? (
                        <span>{u.branchName} <span className="text-muted-foreground">({u.branchCode})</span></span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </TD>
                    <TD className="text-xs">{u.phone ?? '—'}</TD>
                    <TD>
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <ShieldCheck className="h-3 w-3" /> Aktif
                        </span>
                      ) : (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Nonaktif</span>
                      )}
                    </TD>
                    <TD className="text-right">
                      <div className="inline-flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => setEditing(u)}>
                          <Pencil className="mr-1 h-3 w-3" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deactivate(u)}
                          disabled={!u.isActive}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="mr-1 h-3 w-3" /> Nonaktifkan
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateUserDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        branches={branches}
        currentRole={currentRole}
        onCreated={() => router.refresh()}
      />
      <EditUserDialog
        user={editing}
        branches={branches}
        currentRole={currentRole}
        onClose={() => setEditing(null)}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function CreateUserDialog({
  open,
  onOpenChange,
  branches,
  currentRole,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  branches: Branch[];
  currentRole: string;
  onCreated: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.isActive = true;
    if (!payload.branchCode) delete payload.branchCode;
    if (!payload.phone) delete payload.phone;
    const r = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      toast({ variant: 'error', title: 'Gagal menambah pengguna', description: j.error ?? '' });
      return;
    }
    toast({ variant: 'success', title: 'Pengguna ditambahkan' });
    onCreated();
    onOpenChange(false);
  }

  const allowedRoles =
    currentRole === 'SUPER_ADMIN'
      ? ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI']
      : ['ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Pengguna</DialogTitle>
          <DialogDescription>
            Akun baru akan langsung aktif. Password disimpan dengan bcrypt; tidak dapat dilihat ulang.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Nama Lengkap</Label>
            <Input name="name" required minLength={2} />
          </div>
          <div>
            <Label>Username</Label>
            <Input name="username" required pattern="[a-zA-Z0-9._-]+" minLength={3} placeholder="huruf, angka, . _ -" />
          </div>
          <div>
            <Label>Password</Label>
            <Input name="password" type="password" required minLength={8} />
          </div>
          <div>
            <Label>No HP (opsional)</Label>
            <Input name="phone" placeholder="08xx atau 62xx" />
          </div>
          <div>
            <Label>Peran</Label>
            <select name="role" required className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
              {allowedRoles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <Label>Cabang (untuk peran CABANG / PETUGAS)</Label>
            <select name="branchCode" className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
              <option value="">— Tidak terhubung cabang —</option>
              {branches.map((b) => <option key={b.code} value={b.code}>{b.name} ({b.code})</option>)}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditUserDialog({
  user,
  branches,
  currentRole,
  onClose,
  onSaved,
}: {
  user: UserRow | null;
  branches: Branch[];
  currentRole: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  if (!user) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const payload: any = Object.fromEntries(fd.entries());
    payload.isActive = (payload.isActive as string) === 'on';
    if (!payload.password) delete payload.password;
    if (payload.branchCode === '') payload.branchCode = null;
    const r = await fetch(`/api/users/${user!.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!r.ok) {
      toast({ variant: 'error', title: 'Gagal memperbarui pengguna' });
      return;
    }
    toast({ variant: 'success', title: 'Pengguna diperbarui' });
    onSaved();
    onClose();
  }

  const allowedRoles =
    currentRole === 'SUPER_ADMIN'
      ? ['SUPER_ADMIN', 'ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI']
      : ['ADMIN_PUSAT', 'CABANG', 'PETUGAS', 'DIREKSI'];

  return (
    <Dialog open={!!user} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Pengguna</DialogTitle>
          <DialogDescription>{user.name} · @{user.username}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label>Nama Lengkap</Label>
            <Input name="name" defaultValue={user.name} minLength={2} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>No HP</Label>
              <Input name="phone" defaultValue={user.phone ?? ''} placeholder="opsional" />
            </div>
            <div>
              <Label>Reset Password (opsional)</Label>
              <Input name="password" type="password" placeholder="kosongkan jika tidak diubah" minLength={8} />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label>Peran</Label>
              <select name="role" defaultValue={user.role} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
                {allowedRoles.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <Label>Cabang</Label>
              <select name="branchCode" defaultValue={user.branchCode ?? ''} className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm">
                <option value="">— Tidak terhubung —</option>
                {branches.map((b) => <option key={b.code} value={b.code}>{b.name} ({b.code})</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={user.isActive} className="h-4 w-4 accent-primary" />
            Akun aktif
          </label>
          <div className="flex items-center justify-end gap-2 border-t pt-3">
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Menyimpan…' : 'Simpan'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
