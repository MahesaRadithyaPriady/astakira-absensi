import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { QrCode, ScanLine, RefreshCcw, CheckCircle2, XCircle, Eye, Trash2, Clock } from "lucide-react";

export default function Absensi({ user, initialCode }) {
  const isAdmin = user?.role === "admin";

  const isQrExpired = (item) => {
    if (!item?.expires_at) return false;
    const t = new Date(item.expires_at).getTime();
    if (!Number.isFinite(t)) return false;
    return t <= Date.now();
  };

  const weekdayLabels = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

  const getWeekdayLabel = (dateLike) => {
    if (!dateLike) return "Tidak diketahui";
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return "Tidak diketahui";
    const idx = (d.getDay() + 6) % 7;
    return weekdayLabels[idx] || "Tidak diketahui";
  };

  const groupByWeekday = (items, getDateLike) => {
    const map = new Map();
    (Array.isArray(items) ? items : []).forEach((item) => {
      const label = getWeekdayLabel(getDateLike(item));
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(item);
    });

    const ordered = [];
    weekdayLabels.forEach((label) => {
      const arr = map.get(label);
      if (arr?.length) ordered.push([label, arr]);
    });
    const unknown = map.get("Tidak diketahui");
    if (unknown?.length) ordered.push(["Tidak diketahui", unknown]);
    return ordered;
  };

  const groupQrByEventType = (items) => {
    const labels = {
      kedatangan: "Kedatangan",
      istirahat: "Istirahat",
      pulang: "Pulang",
      unknown: "Lainnya",
    };

    const order = ["kedatangan", "istirahat", "pulang", "unknown"];
    const map = new Map();

    (Array.isArray(items) ? items : []).forEach((item) => {
      const raw = item?.event_type ? String(item.event_type) : "";
      const key = raw && labels[raw] ? raw : "unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });

    const grouped = [];
    order.forEach((key) => {
      const arr = map.get(key);
      if (arr?.length) grouped.push([labels[key] || key, arr]);
    });
    return grouped;
  };

  const [qrItems, setQrItems] = useState([]);
  const [isQrLoading, setIsQrLoading] = useState(false);

  const [expiresInMinutes, setExpiresInMinutes] = useState(10);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatePassword, setGeneratePassword] = useState("");
  const [activeQr, setActiveQr] = useState(null);
  const [activeQrSvg, setActiveQrSvg] = useState("");

  const [scanCode, setScanCode] = useState(initialCode || "");
  const [scanStatus, setScanStatus] = useState(null);

  const [selectedQrRecords, setSelectedQrRecords] = useState([]);
  const [isRecordsLoading, setIsRecordsLoading] = useState(false);

  const [myRecords, setMyRecords] = useState([]);
  const [isMyRecordsLoading, setIsMyRecordsLoading] = useState(false);

  useEffect(() => {
    setScanCode(initialCode || "");
  }, [initialCode]);

  useEffect(() => {
    if (isAdmin) {
      refreshQrList();
    } else {
      loadMyRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isGenerateModalOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsGenerateModalOpen(false);
        setGeneratePassword("");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isGenerateModalOpen]);

  const loadMyRecords = async () => {
    setIsMyRecordsLoading(true);
    try {
      const res = await fetch("/attendance/my-records", {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setMyRecords([]);
        return;
      }
      setMyRecords(Array.isArray(data.items) ? data.items : []);
    } finally {
      setIsMyRecordsLoading(false);
    }
  };

  const refreshQrList = async () => {
    setIsQrLoading(true);
    try {
      const res = await fetch("/attendance/qr-codes?status=all", {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setQrItems(Array.isArray(data.items) ? data.items : []);
      }
    } finally {
      setIsQrLoading(false);
    }
  };

  const generateQr = async (pass) => {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    setScanStatus(null);

    const password = String(pass || "").trim();
    if (!password) {
      setScanStatus({ ok: false, message: "Masukkan password akun kamu untuk generate QR." });
      return;
    }

    const res = await fetch("/attendance/qr-codes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        expires_in_minutes: Number(expiresInMinutes) || 10,
        password,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setScanStatus({ ok: false, message: data?.message || "Gagal generate QR." });
      return;
    }

    setActiveQr(data.item || null);
    setActiveQrSvg(typeof data.qr_svg === "string" ? data.qr_svg : "");
    await refreshQrList();

    if (user?.role === "admin" && data?.item?.id) {
      await loadQrRecords(data.item.id);
    }
  };

  const showQr = async (id) => {
    const res = await fetch(`/attendance/qr-codes/${id}`, {
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setScanStatus({ ok: false, message: data?.message || "QR tidak bisa ditampilkan." });
      return;
    }

    setActiveQr(data.item || null);
    const svg = typeof data.qr_svg === "string" ? data.qr_svg : "";
    if (svg && /<html|<!doctype/i.test(svg)) {
      setActiveQrSvg("");
      setScanStatus({ ok: false, message: "Response tidak valid (HTML). Pastikan kamu masih login." });
      return;
    }
    setActiveQrSvg(svg);

    if (user?.role === "admin") {
      await loadQrRecords(id);
    }
  };

  const openQrRecords = async (item) => {
    setScanStatus(null);
    setActiveQr(item || null);
    setActiveQrSvg("");

    if (user?.role === "admin" && item?.id) {
      await loadQrRecords(item.id);
    }
  };

  const deleteQr = async (id) => {
    const target = qrItems.find((x) => x?.id === id);
    const label = target?.code ? ` (${target.code})` : "";
    const confirmed = window.confirm(`Yakin ingin menghapus QR${label}?`);
    if (!confirmed) return;

    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    const res = await fetch(`/attendance/qr-codes/${id}`, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setScanStatus({ ok: false, message: data?.message || "Gagal hapus QR." });
      return;
    }

    if (activeQr?.id === id) {
      setActiveQr(null);
      setActiveQrSvg("");
      setSelectedQrRecords([]);
    }

    await refreshQrList();
  };

  const onSubmitScan = async (e) => {
    e.preventDefault();
    const cleaned = scanCode.trim();
    if (!cleaned) {
      setScanStatus({ ok: false, message: "Masukkan kode hasil scan." });
      return;
    }

    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    const res = await fetch("/attendance/qr-codes/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({ code: cleaned }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setScanStatus({ ok: false, message: data?.message || "Scan gagal." });
      return;
    }

    setScanStatus({ ok: true, message: data?.message || "Berhasil." });

    if (!isAdmin) {
      await loadMyRecords();
    }
  };

  const loadQrRecords = async (qrId) => {
    setIsRecordsLoading(true);
    try {
      const res = await fetch(`/attendance/qr-codes/${qrId}/records`, {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setSelectedQrRecords([]);
        return;
      }
      setSelectedQrRecords(Array.isArray(data.items) ? data.items : []);
    } finally {
      setIsRecordsLoading(false);
    }
  };

  const verifyAttendance = async (attendanceId) => {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    const res = await fetch(`/attendance/records/${attendanceId}/verify`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      setScanStatus({ ok: false, message: data?.message || "Gagal verifikasi." });
      return;
    }

    if (activeQr?.id) {
      await loadQrRecords(activeQr.id);
    }
  };

  const groupedQrItems = groupQrByEventType(qrItems);
  const groupedSelectedQrRecords = groupByWeekday(selectedQrRecords, (x) => x?.scanned_at);
  const groupedMyRecords = groupByWeekday(myRecords, (x) => x?.scanned_at);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {isAdmin && isGenerateModalOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
              role="dialog"
              aria-modal="true"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  setIsGenerateModalOpen(false);
                  setGeneratePassword("");
                }
              }}
            >
              <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Konfirmasi Pembuatan QR</div>
                    <div className="mt-1 text-sm text-slate-600">
                      Masukkan password akun admin yang sedang login untuk melanjutkan.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsGenerateModalOpen(false);
                      setGeneratePassword("");
                    }}
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    aria-label="Tutup"
                  >
                    ✕
                  </button>
                </div>

                <div className="p-5">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <input
                    value={generatePassword}
                    onChange={(e) => setGeneratePassword(e.target.value)}
                    type="password"
                    placeholder="Masukkan password"
                    className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                    autoFocus
                    onKeyDown={async (e) => {
                      if (e.key === "Enter") {
                        const p = generatePassword;
                        setIsGenerateModalOpen(false);
                        setGeneratePassword("");
                        await generateQr(p);
                      }
                    }}
                  />

                  <div className="mt-2 text-xs text-slate-500">Tekan Enter untuk langsung generate.</div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsGenerateModalOpen(false);
                        setGeneratePassword("");
                      }}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const p = generatePassword;
                        setIsGenerateModalOpen(false);
                        setGeneratePassword("");
                        await generateQr(p);
                      }}
                      className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Generate QR
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-slate-900">Absensi QR</div>
            <div className="mt-1 text-sm text-slate-600">
              Scan QR menggunakan kamera HP. Setelah terbuka di browser, kode akan otomatis masuk ke tab Absensi.
            </div>
          </div>
        </div>

        {isAdmin ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Clock className="h-4 w-4" />
                  Masa aktif (menit)
                </div>
                <input
                  value={expiresInMinutes}
                  onChange={(e) => setExpiresInMinutes(e.target.value)}
                  type="number"
                  min={1}
                  max={1440}
                  className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                />
              </div>
              <div className="mt-3 text-xs text-slate-500">Contoh: 10 menit.</div>
            </div>

            <button
              type="button"
              onClick={() => setIsGenerateModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <RefreshCcw className="h-4 w-4" />
              Generate QR
            </button>
          </div>
        ) : null}

        <div className={`mt-6 grid grid-cols-1 gap-4 ${isAdmin ? "sm:grid-cols-2" : ""}`}>
          {isAdmin ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <QrCode className="h-4 w-4" />
                QR Aktif
              </div>
              <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">Kode</div>
                <div className="mt-1 break-all font-mono text-sm font-semibold text-slate-900">
                  {activeQr?.code || "Belum ada QR aktif."}
                </div>
                <div className="mt-2 text-xs text-slate-500">Jenis: {activeQr?.event_type ? String(activeQr.event_type) : "-"}</div>
                <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3">
                  {activeQrSvg ? (
                    <div
                      className="mx-auto w-64 max-w-full [&>svg]:block [&>svg]:w-full [&>svg]:h-auto"
                      dangerouslySetInnerHTML={{ __html: activeQrSvg }}
                    />
                  ) : (
                    <div className="text-xs text-slate-500">QR akan tampil di sini.</div>
                  )}
                </div>
                <div className="mt-3 text-xs text-slate-500">
                  Expired: {activeQr?.expires_at ? new Date(activeQr.expires_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ScanLine className="h-4 w-4" />
              Scan QR
            </div>

            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              Arahkan kamera HP ke QR. Kamu akan otomatis dibawa ke halaman Absensi.
            </div>

            <form onSubmit={onSubmitScan} className="mt-3 space-y-3">
              <input
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="Masukkan/paste kode QR"
                className="block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
              />

              {scanStatus ? (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm ${
                    scanStatus.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {scanStatus.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4" />
                    )}
                    <div>{scanStatus.message}</div>
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Validasi Scan
              </button>
            </form>
          </div>
        </div>

        {isAdmin ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-slate-900">Daftar QR</div>
            <button
              type="button"
              onClick={refreshQrList}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
              disabled={isQrLoading}
            >
              <RefreshCcw className="h-4 w-4" />
              Refresh
            </button>
          </div>

          <div className="mt-3">
            <div className="sm:hidden">
              {qrItems.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                  Belum ada data QR.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedQrItems.map(([label, items]) => (
                    <div key={label} className="space-y-3">
                      <div className="text-xs font-semibold text-slate-700">{label}</div>
                      <div className="grid grid-cols-1 gap-3">
                        {items.map((item) => (
                          (() => {
                            const expired = !item.is_active || isQrExpired(item);
                            return (
                          <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs text-slate-500">Code</div>
                                <div className="mt-1 break-all font-mono text-xs font-semibold text-slate-900">{item.code}</div>
                              </div>

                              <span
                                className={`shrink-0 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  !expired ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {!expired ? "Aktif" : "Expired"}
                              </span>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <div className="text-slate-500">Jenis</div>
                                <div className="mt-1 font-semibold text-slate-900">
                                  {item.event_type ? String(item.event_type) : "-"}
                                </div>
                              </div>
                              <div>
                                <div className="text-slate-500">Expires</div>
                                <div className="mt-1 text-slate-700">
                                  {item.expires_at ? new Date(item.expires_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 flex gap-2">
                              <button
                                type="button"
                                onClick={() => showQr(item.id)}
                                disabled={expired}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Eye className="h-4 w-4" />
                                Tampilkan
                              </button>
                              <button
                                type="button"
                                onClick={() => openQrRecords(item)}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                              >
                                <ScanLine className="h-4 w-4" />
                                Riwayat
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteQr(item.id)}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                                Hapus
                              </button>
                            </div>
                          </div>
                            );
                          })()
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 sm:block">
              <div className="grid grid-cols-12 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
                <div className="col-span-4">Code</div>
                <div className="col-span-2">Jenis</div>
                <div className="col-span-4">Expires</div>
                <div className="col-span-2">Status</div>
              </div>

              <div className="divide-y divide-slate-200">
                {qrItems.length === 0 ? (
                  <div className="px-4 py-4 text-sm text-slate-500">Belum ada data QR.</div>
                ) : (
                  groupedQrItems.flatMap(([label, items]) => [
                    <div key={`day-${label}`} className="grid grid-cols-12 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                      <div className="col-span-12">{label}</div>
                    </div>,
                    ...items.map((item) => (
                      (() => {
                        const expired = !item.is_active || isQrExpired(item);
                        return (
                      <div key={item.id} className="grid grid-cols-12 items-center px-4 py-3 text-sm">
                        <div className="col-span-4 break-all font-mono text-xs font-semibold text-slate-900">{item.code}</div>
                        <div className="col-span-2 text-xs text-slate-700">
                          {item.event_type ? String(item.event_type) : "-"}
                        </div>
                        <div className="col-span-4 text-xs text-slate-700">
                          {item.expires_at ? new Date(item.expires_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                        </div>
                        <div className="col-span-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              !expired ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {!expired ? "Aktif" : "Expired"}
                          </span>
                        </div>
                        <div className="col-span-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => showQr(item.id)}
                            disabled={expired}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                            title={!expired ? "Tampilkan QR" : "QR sudah expired"}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openQrRecords(item)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
                            title="Lihat riwayat scan"
                          >
                            <ScanLine className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteQr(item.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-red-700 shadow-sm transition hover:bg-red-50"
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                        );
                      })()
                    )),
                  ])
                )}
              </div>
            </div>
          </div>

          {user?.role === "admin" ? (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-slate-900">Riwayat Absensi (QR dipilih)</div>
                {activeQr?.id ? (
                  <button
                    type="button"
                    onClick={() => loadQrRecords(activeQr.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                    disabled={isRecordsLoading}
                  >
                    <RefreshCcw className="h-4 w-4" />
                    Refresh
                  </button>
                ) : null}
              </div>

              <div className="mt-2 text-xs text-slate-600">
                {activeQr?.code ? `QR: ${activeQr.code}` : "Klik tombol Tampilkan pada QR untuk melihat riwayat absensi."}
              </div>

              <div className="mt-3">
                <div className="sm:hidden">
                  {isRecordsLoading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">Memuat...</div>
                  ) : selectedQrRecords.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                      Belum ada absensi untuk QR ini.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {groupedSelectedQrRecords.map(([label, items]) => (
                        <div key={label} className="space-y-3">
                          <div className="text-xs font-semibold text-slate-700">{label}</div>
                          <div className="grid grid-cols-1 gap-3">
                            {items.map((r) => (
                              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-slate-900">{r.user?.name || `User #${r.user_id}`}</div>
                                    <div className="mt-1 text-xs text-slate-500">{r.user?.email || "-"}</div>
                                  </div>
                                  <span
                                    className={`shrink-0 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                      r.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                                    }`}
                                  >
                                    {r.is_verified ? "Terverifikasi" : "Menunggu"}
                                  </span>
                                </div>

                                <div className="mt-3 text-xs text-slate-700">
                                  Scan: {r.scanned_at ? new Date(r.scanned_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                                </div>

                                <div className="mt-4">
                                  <button
                                    type="button"
                                    onClick={() => verifyAttendance(r.id)}
                                    disabled={r.is_verified}
                                    className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Verify
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white sm:block">
                  <div className="grid grid-cols-12 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
                    <div className="col-span-4">Pekerja</div>
                    <div className="col-span-3">Scan</div>
                    <div className="col-span-3">Status</div>
                    <div className="col-span-2 text-right">Aksi</div>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {isRecordsLoading ? (
                      <div className="px-4 py-4 text-sm text-slate-500">Memuat...</div>
                    ) : selectedQrRecords.length === 0 ? (
                      <div className="px-4 py-4 text-sm text-slate-500">Belum ada absensi untuk QR ini.</div>
                    ) : (
                      groupedSelectedQrRecords.flatMap(([label, items]) => [
                        <div key={`day-${label}`} className="bg-white px-4 py-2 text-xs font-semibold text-slate-700">
                          {label}
                        </div>,
                        ...items.map((r) => (
                          <div key={r.id} className="grid grid-cols-12 items-center px-4 py-3 text-sm">
                            <div className="col-span-4">
                              <div className="text-xs font-semibold text-slate-900">{r.user?.name || `User #${r.user_id}`}</div>
                              <div className="text-xs text-slate-500">{r.user?.email || "-"}</div>
                            </div>
                            <div className="col-span-3 text-xs text-slate-700">
                              {r.scanned_at ? new Date(r.scanned_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                            </div>
                            <div className="col-span-3">
                              <span
                                className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  r.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {r.is_verified ? "Terverifikasi" : "Menunggu"}
                              </span>
                            </div>
                            <div className="col-span-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => verifyAttendance(r.id)}
                                disabled={r.is_verified}
                                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Verify
                              </button>
                            </div>
                          </div>
                        )),
                      ])
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-slate-900">Riwayat Absensi Saya</div>
              <button
                type="button"
                onClick={loadMyRecords}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                disabled={isMyRecordsLoading}
              >
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            <div className="mt-3">
              {isMyRecordsLoading ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">Memuat...</div>
              ) : myRecords.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">
                  Belum ada riwayat absensi.
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedMyRecords.map(([label, items]) => (
                    <div key={label} className="space-y-3">
                      <div className="text-xs font-semibold text-slate-700">{label}</div>
                      <div className="grid grid-cols-1 gap-3">
                        {items.map((r) => (
                          <div key={r.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs text-slate-500">Jenis</div>
                                <div className="mt-1 text-xs font-semibold text-slate-900">
                                  {r.event_type ? String(r.event_type) : r.qr?.event_type ? String(r.qr.event_type) : "-"}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  r.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {r.is_verified ? "Terverifikasi" : "Menunggu"}
                              </span>
                            </div>

                            <div className="mt-3 text-xs text-slate-700">
                              Waktu scan: {r.scanned_at ? new Date(r.scanned_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "-"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="text-sm font-semibold text-slate-900">Info</div>
        <div className="mt-2 text-sm text-slate-600">Cara pakai:</div>
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            1) Klik <span className="font-semibold">Generate QR</span> dan tentukan berapa menit QR berlaku.
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            2) QR akan muncul di kotak <span className="font-semibold">QR Aktif</span>. Selama masih berlaku, kamu bisa menampilkan ulang QR dari tabel dengan tombol <span className="font-semibold">Tampilkan</span>.
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            3) Scan QR:
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <div>- Scan menggunakan kamera HP. QR akan membuka link ke halaman Absensi.</div>
              <div>- Jika belum login, kamu akan diminta login dulu, lalu otomatis kembali ke tab Absensi.</div>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            4) Klik <span className="font-semibold">Validasi Scan</span> untuk mengecek apakah QR masih berlaku.
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            5) Catatan:
            <div className="mt-2 space-y-1 text-sm text-slate-600">
              <div>- Jika sudah lewat waktunya, QR tidak bisa dipakai dan tidak bisa ditampilkan lagi.</div>
              <div>- Tombol <span className="font-semibold">Hapus</span> akan menghapus QR dari daftar.</div>
              <div>- Admin dapat melakukan verifikasi absensi pada riwayat QR.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
