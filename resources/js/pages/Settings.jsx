import { useEffect, useMemo, useState } from "react";
import { RefreshCcw, Save, CheckCircle2, XCircle, Settings as SettingsIcon } from "lucide-react";

export default function Settings({ user }) {
  const isAdmin = user?.role === "admin";

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [windows, setWindows] = useState({
    kedatangan: { start: "08:00", end: "10:00" },
    istirahat: { start: "12:00", end: "13:00" },
    pulang: { start: "16:00", end: "18:00" },
  });

  const windowKeys = useMemo(() => ["kedatangan", "istirahat", "pulang"], []);

  const normalizeTime = (value) => {
    const v = String(value || "").trim();
    const m = v.match(/^(\d{1,2}):(\d{1,2})/);
    if (!m) return "";

    let h = Number(m[1]);
    let min = Number(m[2]);
    if (Number.isNaN(h) || Number.isNaN(min)) return "";
    h = Math.max(0, Math.min(23, h));
    min = Math.max(0, Math.min(59, min));

    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  };

  const load = async () => {
    setIsLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/admin/attendance-settings", {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setMessage({ ok: false, text: data?.message || "Gagal memuat settings." });
        return;
      }

      const item = data.item || {};
      setTimezone(item.timezone || "Asia/Jakarta");

      const incoming = item.qr_windows || {};
      setWindows((prev) => {
        const next = { ...prev };
        windowKeys.forEach((k) => {
          const start = incoming?.[k]?.start ?? prev?.[k]?.start ?? "";
          const end = incoming?.[k]?.end ?? prev?.[k]?.end ?? "";
          next[k] = { start: String(start), end: String(end) };
        });
        return next;
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const setWindowValue = (key, field, value) => {
    setWindows((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: String(value ?? ""),
      },
    }));
  };

  const normalizeWindows = (input) => {
    const src = input && typeof input === "object" ? input : {};
    const next = {};
    windowKeys.forEach((k) => {
      const start = normalizeTime(src?.[k]?.start);
      const end = normalizeTime(src?.[k]?.end);
      next[k] = {
        start: start || "",
        end: end || "",
      };
    });
    return next;
  };

  const save = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setMessage(null);

    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    try {
      const normalized = normalizeWindows(windows);
      const res = await fetch("/admin/attendance-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          timezone,
          qr_windows: normalized,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setMessage({ ok: false, text: data?.message || "Gagal menyimpan settings." });
        return;
      }
      setMessage({ ok: true, text: "Settings tersimpan." });
      await load();
    } finally {
      setIsSaving(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-semibold text-slate-900">Settings</div>
        <div className="mt-2 text-sm text-slate-600">Tidak punya akses.</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <SettingsIcon className="h-4 w-4" />
              Settings Absensi
            </div>
            <div className="mt-1 text-sm text-slate-600">Atur jam pembuatan QR (kedatangan/istirahat/pulang) dan timezone.</div>
          </div>
          <button
            type="button"
            onClick={load}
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

        <div className="mt-6 space-y-6">
          <div>
            <div className="text-xs font-semibold text-slate-600">Timezone</div>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              placeholder="Asia/Jakarta"
            />
            <div className="mt-2 text-xs text-slate-500">Contoh: Asia/Jakarta</div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-600">Jam QR</div>
            <div className="mt-3 space-y-3">
              {windowKeys.map((k) => (
                <div key={k} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-sm font-semibold text-slate-900">{k}</div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs font-semibold text-slate-600">Mulai</div>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="^\\d{2}:\\d{2}$"
                        value={windows?.[k]?.start || ""}
                        onChange={(e) => setWindowValue(k, "start", e.target.value)}
                        onBlur={(e) => setWindowValue(k, "start", normalizeTime(e.target.value))}
                        placeholder="HH:mm"
                        className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-600">Selesai</div>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="^\\d{2}:\\d{2}$"
                        value={windows?.[k]?.end || ""}
                        onChange={(e) => setWindowValue(k, "end", e.target.value)}
                        onBlur={(e) => setWindowValue(k, "end", normalizeTime(e.target.value))}
                        placeholder="HH:mm"
                        className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={save}
            disabled={isSaving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            Simpan Settings
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-semibold text-slate-900">Info</div>
        <div className="mt-2 text-sm text-slate-600">QR hanya bisa dibuat pada jam yang kamu set di sini.</div>
      </div>
    </div>
  );
}
