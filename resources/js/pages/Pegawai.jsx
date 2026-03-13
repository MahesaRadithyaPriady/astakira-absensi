import { useEffect, useMemo, useState } from "react";
import { RefreshCcw, UserPlus, CheckCircle2, XCircle, ShieldCheck, ShieldX, Pencil, Trash2, Save } from "lucide-react";

export default function Pegawai({ user }) {
  const isAdmin = user?.role === "admin";

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("aktif");
  const [isVerified, setIsVerified] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const visibleItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  const loadEmployees = async () => {
    setIsLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/admin/employees", {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setItems([]);
        setMessage({ ok: false, text: data?.message || "Gagal memuat pegawai." });
        return;
      }
      setItems(Array.isArray(data.items) ? data.items : []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadEmployees();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const createEmployee = async (e) => {
    e.preventDefault();
    setMessage(null);

    const cleanedName = name.trim();
    const cleanedEmail = email.trim();
    if (!cleanedName || !cleanedEmail) {
      setMessage({ ok: false, text: "Nama dan email wajib diisi." });
      return;
    }

    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    const isEdit = !!editingId;
    const url = isEdit ? `/admin/employees/${editingId}` : "/admin/employees";
    const method = isEdit ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        name: cleanedName,
        email: cleanedEmail,
        password: password.trim() || undefined,
        status,
        is_verified: isVerified,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setMessage({ ok: false, text: data?.message || (isEdit ? "Gagal update pegawai." : "Gagal menambah pegawai.") });
      return;
    }

    if (isEdit) {
      setMessage({ ok: true, text: "Pegawai diperbarui." });
    } else {
      const generated = data?.generated_password;
      if (generated) {
        setMessage({ ok: true, text: `Pegawai dibuat. Password otomatis: ${generated}` });
      } else {
        setMessage({ ok: true, text: "Pegawai dibuat." });
      }
    }

    setName("");
    setEmail("");
    setPassword("");
    setStatus("aktif");
    setIsVerified(false);
    setEditingId(null);

    await loadEmployees();
  };

  const startEdit = (u) => {
    setEditingId(u.id);
    setName(u.name || "");
    setEmail(u.email || "");
    setPassword("");
    setStatus(u.status || "aktif");
    setIsVerified(!!u.is_verified);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setPassword("");
    setStatus("aktif");
    setIsVerified(false);
  };

  const deleteEmployee = async (u) => {
    const confirmed = window.confirm(`Yakin ingin menghapus pegawai (${u.email})?`);
    if (!confirmed) return;

    setMessage(null);
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    const res = await fetch(`/admin/employees/${u.id}`, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setMessage({ ok: false, text: data?.message || "Gagal hapus pegawai." });
      return;
    }

    if (editingId === u.id) {
      cancelEdit();
    }
    await loadEmployees();
  };

  const updateEmployee = async (id, payload) => {
    setMessage(null);
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");

    const res = await fetch(`/admin/employees/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setMessage({ ok: false, text: data?.message || "Gagal update pegawai." });
      return;
    }

    await loadEmployees();
  };

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-semibold text-slate-900">Pegawai</div>
        <div className="mt-2 text-sm text-slate-600">Tidak punya akses.</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">Daftar Pegawai</div>
            <div className="mt-1 text-sm text-slate-600">Kelola akun pegawai: verifikasi dan status aktif/nonaktif.</div>
          </div>
          <button
            type="button"
            onClick={loadEmployees}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
            disabled={isLoading}
          >
            <RefreshCcw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {message ? (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
              message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-start gap-2">
              {message.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4" /> : <XCircle className="mt-0.5 h-4 w-4" />}
              <div>{message.text}</div>
            </div>
          </div>
        ) : null}

        <div className="mt-4">
          <div className="sm:hidden">
            {isLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">Memuat...</div>
            ) : visibleItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">Belum ada pegawai.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {visibleItems.map((u) => (
                  <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">{u.name}</div>
                        <div className="mt-1 text-xs text-slate-500">{u.email}</div>
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                            u.status === "aktif" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {u.status === "aktif" ? "Aktif" : "Nonaktif"}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                            u.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {u.is_verified ? "Terverifikasi" : "Belum"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => updateEmployee(u.id, { status: u.status === "aktif" ? "nonaktif" : "aktif" })}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                      >
                        {u.status === "aktif" ? <ShieldX className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                        {u.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateEmployee(u.id, { is_verified: !u.is_verified })}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          u.is_verified ? "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50" : "bg-slate-900 text-white hover:bg-slate-800"
                        }`}
                      >
                        {u.is_verified ? <ShieldX className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                        {u.is_verified ? "Batalkan" : "Verifikasi"}
                      </button>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(u)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEmployee(u)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Hapus
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white sm:block">
            <div className="grid grid-cols-12 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
              <div className="col-span-4">Nama</div>
              <div className="col-span-4">Email</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-2">Verifikasi</div>
            </div>

            <div className="divide-y divide-slate-200">
              {isLoading ? (
                <div className="px-4 py-4 text-sm text-slate-500">Memuat...</div>
              ) : visibleItems.length === 0 ? (
                <div className="px-4 py-4 text-sm text-slate-500">Belum ada pegawai.</div>
              ) : (
                visibleItems.map((u) => (
                  <div key={u.id} className="grid grid-cols-12 items-center px-4 py-3 text-sm">
                    <div className="col-span-4">
                      <div className="text-sm font-semibold text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">#{u.id}</div>
                    </div>
                    <div className="col-span-4 min-w-0">
                      <div className="truncate text-sm text-slate-700">{u.email}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEmployee(u)}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                          Hapus
                        </button>
                      </div>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => updateEmployee(u.id, { status: u.status === "aktif" ? "nonaktif" : "aktif" })}
                        className={`inline-flex w-full items-center justify-center gap-2 overflow-hidden truncate rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          u.status === "aktif"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {u.status === "aktif" ? "Aktif" : "Nonaktif"}
                      </button>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => updateEmployee(u.id, { is_verified: !u.is_verified })}
                        className={`inline-flex w-full items-center justify-center gap-2 overflow-hidden truncate rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          u.is_verified
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        }`}
                      >
                        {u.is_verified ? "Terverifikasi" : "Belum"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {editingId ? <Pencil className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {editingId ? "Edit Pegawai" : "Tambah Pegawai"}
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
            >
              Batal
            </button>
          ) : null}
        </div>
        <form onSubmit={createEmployee} className="mt-4 space-y-3">
          <div>
            <div className="text-xs font-semibold text-slate-600">Nama</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="Nama pegawai"
            />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Email</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="pegawai@contoh.com"
              type="email"
            />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-600">Password (opsional)</div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="Kosongkan untuk auto generate"
              type="text"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs font-semibold text-slate-600">Status</div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              >
                <option value="aktif">aktif</option>
                <option value="nonaktif">nonaktif</option>
              </select>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-600">Verifikasi</div>
              <button
                type="button"
                onClick={() => setIsVerified((v) => !v)}
                className={`mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  isVerified ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100" : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200"
                }`}
              >
                {isVerified ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {isVerified ? "Terverifikasi" : "Belum"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {editingId ? <Save className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {editingId ? "Simpan" : "Tambah"}
          </button>
        </form>
      </div>
    </div>
  );
}
