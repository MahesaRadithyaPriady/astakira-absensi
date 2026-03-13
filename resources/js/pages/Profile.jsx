import { useEffect, useState } from "react";
import { Save, CheckCircle2, XCircle, UserCircle2 } from "lucide-react";

export default function Profile({ user, onUpdated }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
  }, [user?.name, user?.email]);

  const save = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setMessage(null);

    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");

    try {
      const res = await fetch("/auth/me", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          name: String(name || "").trim(),
          email: String(email || "").trim(),
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: newPasswordConfirmation,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setMessage({ ok: false, text: data?.message || "Gagal menyimpan profil." });
        return;
      }

      if (data?.csrf_token) {
        document.querySelector('meta[name="csrf-token"]')?.setAttribute("content", data.csrf_token);
      }

      setCurrentPassword("");
      setNewPassword("");
      setNewPasswordConfirmation("");

      setMessage({ ok: true, text: "Profil berhasil diperbarui." });
      if (typeof onUpdated === "function") onUpdated(data.user || null);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserCircle2 className="h-4 w-4" />
              Profile
            </div>
            <div className="mt-1 text-sm text-slate-600">Edit data akun yang sedang login.</div>
          </div>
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

        <div className="mt-6 space-y-5">
          <div>
            <div className="text-xs font-semibold text-slate-600">Nama</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="Nama"
            />
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600">Email</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="Email"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-sm font-semibold text-slate-900">Ganti Password (opsional)</div>
            <div className="mt-1 text-xs text-slate-600">Isi hanya jika ingin mengganti password.</div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="text-xs font-semibold text-slate-600">Password saat ini</div>
                <input
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  type="password"
                  className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                  placeholder="Password saat ini"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-600">Password baru</div>
                <input
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  type="password"
                  className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                  placeholder="Password baru"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-600">Konfirmasi password baru</div>
                <input
                  value={newPasswordConfirmation}
                  onChange={(e) => setNewPasswordConfirmation(e.target.value)}
                  type="password"
                  className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                  placeholder="Konfirmasi password baru"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={isSaving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            Simpan Perubahan
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-semibold text-slate-900">Info</div>
        <div className="mt-2 text-sm text-slate-600">
          Data yang bisa diubah:
          <div className="mt-2 space-y-1">
            <div>- Nama</div>
            <div>- Email</div>
            <div>- Password (opsional)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
