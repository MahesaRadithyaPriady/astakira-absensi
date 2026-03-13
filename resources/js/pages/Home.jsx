import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Absensi from "./Absensi";
import Pegawai from "./Pegawai";
import SettingsPage from "./Settings";
import ProfilePage from "./Profile";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  LayoutDashboard,
  ClipboardCheck,
  QrCode,
  ScanLine,
  RefreshCcw,
  CheckCircle2,
  XCircle,
  Eye,
  Calendar,
  BarChart3,
  Users,
  Settings,
  UserCircle2,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";

export default function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeKey, setActiveKey] = useState("dashboard");

  const [absensiInitialCode, setAbsensiInitialCode] = useState("");

  const [dashboardFrom, setDashboardFrom] = useState("");
  const [dashboardTo, setDashboardTo] = useState("");
  const [dashboardStats, setDashboardStats] = useState(null);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");

  const [todayStatus, setTodayStatus] = useState(null);
  const [isTodayStatusLoading, setIsTodayStatusLoading] = useState(false);

  const navItems = useMemo(
    () => [
      {
        key: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        key: "absensi",
        label: "Absensi",
        icon: ClipboardCheck,
      },
      {
        key: "pegawai",
        label: "Pegawai",
        icon: Users,
      },
      {
        key: "settings",
        label: "Settings",
        icon: Settings,
      },
      {
        key: "profile",
        label: "Profile",
        icon: UserCircle2,
      },
    ],
    []
  );

  const visibleNavItems = useMemo(() => {
    const isAdmin = user?.role === "admin";
    return navItems.filter((x) => {
      if (x.key === "pegawai") return isAdmin;
      if (x.key === "settings") return isAdmin;
      return true;
    });
  }, [navItems, user?.role]);

  useEffect(() => {
    let isMounted = true;

    const tab = (params?.tab || "").toString();
    const normalizedTab = tab && ["dashboard", "absensi", "pegawai", "settings", "profile"].includes(tab) ? tab : "dashboard";

    const qs = new URLSearchParams(location.search);
    const code = qs.get("code") || "";

    (async () => {
      try {
        const res = await fetch("/auth/me", {
          headers: {
            "X-Requested-With": "XMLHttpRequest",
          },
        });
        const data = await res.json().catch(() => ({}));
        if (!isMounted) return;

        if (!res.ok || !data?.ok) {
          navigate("/login", { replace: true });
          return;
        }

        if (data?.csrf_token) {
          document
            .querySelector('meta[name="csrf-token"]')
            ?.setAttribute("content", data.csrf_token);
        }

        setUser(data.user || null);

        if ((data.user?.role ?? null) !== "admin" && (normalizedTab === "pegawai" || normalizedTab === "settings")) {
          setActiveKey("dashboard");
          navigate("/dashboard", { replace: true });
          return;
        }

        setActiveKey(normalizedTab);

        if (code) {
          setAbsensiInitialCode(code);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [location.search, navigate, params?.tab]);

  useEffect(() => {
    if (!user) return;

    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const res = await fetch("/auth/me", {
          headers: {
            "X-Requested-With": "XMLHttpRequest",
          },
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) return;

        if (data?.csrf_token) {
          document
            .querySelector('meta[name="csrf-token"]')
            ?.setAttribute("content", data.csrf_token);
        }

        if (!data?.ok) {
          if (data?.action === "inactive") {
            navigate("/inactive", { replace: true });
            return;
          }
          if (data?.action === "verify_required" || data?.verified === "no") {
            navigate("/verified", { replace: true });
            return;
          }
          navigate("/login", { replace: true });
          return;
        }

        setUser(data.user || null);
      } catch {
        // ignore
      }
    };

    const id = window.setInterval(tick, 10000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, [navigate, user]);

  useEffect(() => {
    if ((user?.role ?? null) !== "admin" && (activeKey === "pegawai" || activeKey === "settings")) {
      setActiveKey("dashboard");
    }
  }, [activeKey, user?.role]);

  const navigateToKey = (key) => {
    const target = key === "dashboard" ? "/dashboard" : `/dashboard/${key}`;
    navigate(target);
  };

  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") return;

    if (dashboardFrom && dashboardTo) return;

    const today = new Date();
    const yyyyMmDd = (d) => {
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };
    const start = new Date(today);
    start.setDate(today.getDate() - 6);

    setDashboardFrom(yyyyMmDd(start));
    setDashboardTo(yyyyMmDd(today));
  }, [dashboardFrom, dashboardTo, user]);

  const loadDashboardStats = async (from, to) => {
    setIsDashboardLoading(true);
    setDashboardError("");
    try {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);

      const res = await fetch(`/admin/dashboard/stats?${qs.toString()}`, {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setDashboardStats(null);
        setDashboardError(data?.message || "Gagal memuat statistik.");
        return;
      }
      setDashboardStats(data);
    } finally {
      setIsDashboardLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    if (user.role !== "admin") return;
    if (activeKey !== "dashboard") return;
    if (!dashboardFrom || !dashboardTo) return;

    loadDashboardStats(dashboardFrom, dashboardTo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, dashboardFrom, dashboardTo, user?.role]);

  const loadTodayStatus = async () => {
    setIsTodayStatusLoading(true);
    try {
      const res = await fetch("/attendance/today-status", {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setTodayStatus(null);
        return;
      }
      setTodayStatus(data);
    } finally {
      setIsTodayStatusLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    if (user.role === "admin") return;
    if (activeKey !== "dashboard") return;
    loadTodayStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, user?.role]);

  const onLogout = async () => {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");

    const form = document.createElement("form");
    form.method = "POST";
    form.action = "/auth/logout";

    const tokenInput = document.createElement("input");
    tokenInput.type = "hidden";
    tokenInput.name = "_token";
    tokenInput.value = csrf || "";
    form.appendChild(tokenInput);

    document.body.appendChild(form);
    form.submit();
  };

  if (isLoading) return null;

  return (
    <div className="min-h-dvh bg-slate-50">
      <div className="flex min-h-dvh">
        <aside
          className={`sticky top-0 hidden h-dvh flex-col overflow-hidden border-r border-slate-200 bg-white transition-[width] duration-300 ease-in-out sm:flex ${
            isSidebarCollapsed ? "w-[76px]" : "w-[280px]"
          }`}
        >
         

          <div className="flex items-center justify-between gap-3 px-4 py-4">
            {isSidebarCollapsed ? (
              <div className="flex flex-1 items-center justify-center">
                <img
                  src="/img/logo/logo-brand.png"
                  alt="ASTAKIRA MEDIA"
                  className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200"
                />
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <img
                  src="/img/logo/logo-brand.png"
                  alt="ASTAKIRA MEDIA"
                  className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200"
                />
                <div>
                  <div className="text-sm font-semibold tracking-tight text-slate-900">ASTAKIRA MEDIA</div>
                  <div className="text-xs text-slate-500">Dashboard</div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
              aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isSidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <div className="px-3">
            <div className="space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.key === activeKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateToKey(item.key)}
                    className={`group flex w-full items-center rounded-xl py-2.5 text-left text-sm font-semibold transition ${
                      isSidebarCollapsed ? "justify-center px-2" : "gap-3 px-3"
                    } ${
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                    title={isSidebarCollapsed ? item.label : undefined}
                  >
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-xl ${
                        isActive ? "bg-white/10" : "bg-slate-100 group-hover:bg-white"
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${isActive ? "text-white" : "text-slate-700"}`} />
                    </span>
                    {!isSidebarCollapsed ? (
                      <span className="truncate">{item.label}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto border-t border-slate-200 p-3">
            <button
              type="button"
              onClick={onLogout}
              className={`group flex w-full items-center rounded-xl py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 ${
                isSidebarCollapsed ? "justify-center px-2" : "gap-3 px-3"
              }`}
              title={isSidebarCollapsed ? "Logout" : undefined}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 group-hover:bg-white">
                <LogOut className="h-5 w-5 text-slate-700" />
              </span>
              {!isSidebarCollapsed ? <span className="truncate">Logout</span> : null}
            </button>
          </div>
        </aside>

        <main className="flex-1 pb-24 sm:pb-0">
          <div className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div>
                <div className="text-lg font-semibold tracking-tight text-slate-900">{navItems.find((x) => x.key === activeKey)?.label}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {user ? (
                    <span>
                      Login sebagai <span className="font-semibold">{user.name}</span> ({user.email})
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="hidden items-center gap-3 sm:flex">
                <img
                  src="/img/logo/logo-brand.png"
                  alt="ASTAKIRA MEDIA"
                  className="h-9 w-9 rounded-xl object-contain ring-1 ring-slate-200"
                />
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            {activeKey === "absensi" ? (
              <Absensi user={user} initialCode={absensiInitialCode} />
            ) : activeKey === "pegawai" ? (
              <Pegawai user={user} />
            ) : activeKey === "settings" ? (
              <SettingsPage user={user} />
            ) : activeKey === "profile" ? (
              <ProfilePage
                user={user}
                onUpdated={(next) => {
                  if (next) setUser(next);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                  {user?.role === "admin" ? (
                    <>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <BarChart3 className="h-4 w-4" />
                            Statistik Absensi
                          </div>
                          <div className="mt-1 text-sm text-slate-600">Ringkasan kedatangan, istirahat, dan pulang per hari.</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => loadDashboardStats(dashboardFrom, dashboardTo)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                          disabled={isDashboardLoading}
                        >
                          <RefreshCcw className="h-4 w-4" />
                          Refresh
                        </button>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Jumlah pegawai</div>
                          <div className="mt-1 text-lg font-semibold text-slate-900">{dashboardStats?.employees?.total ?? "-"}</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Range</div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">
                            {dashboardStats?.range?.from || "-"} → {dashboardStats?.range?.to || "-"}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Timezone</div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">{dashboardStats?.timezone || "-"}</div>
                        </div>
                      </div>

                      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                              <Calendar className="h-4 w-4" />
                              Filter tanggal
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
                            <div>
                              <div className="text-xs font-semibold text-slate-600">Dari</div>
                              <input
                                type="date"
                                value={dashboardFrom}
                                onChange={(e) => setDashboardFrom(e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                              />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-600">Sampai</div>
                              <input
                                type="date"
                                value={dashboardTo}
                                onChange={(e) => setDashboardTo(e.target.value)}
                                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => loadDashboardStats(dashboardFrom, dashboardTo)}
                              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                              disabled={isDashboardLoading || !dashboardFrom || !dashboardTo}
                            >
                              <RefreshCcw className="h-4 w-4" />
                              Terapkan
                            </button>
                          </div>
                        </div>

                        {dashboardError ? (
                          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{dashboardError}</div>
                        ) : null}
                      </div>

                      <div className="mt-5">
                        <div className="text-xs font-semibold text-slate-600">Chart (jumlah scan per hari)</div>

                        {(() => {
                          const days = Array.isArray(dashboardStats?.days) ? dashboardStats.days : [];
                          const events = dashboardStats?.summary?.events || ["kedatangan", "istirahat", "pulang"];

                          const chartData = days.map((d) => {
                            const counts = d?.counts || {};
                            const times = d?.times || {};
                            return {
                              date: d?.date || "-",
                              kedatangan: counts?.kedatangan?.total || 0,
                              istirahat: counts?.istirahat?.total || 0,
                              pulang: counts?.pulang?.total || 0,
                              kedatangan_avg: times?.kedatangan?.avg || "-",
                              istirahat_avg: times?.istirahat?.avg || "-",
                              pulang_avg: times?.pulang?.avg || "-",
                            };
                          });

                          if (!chartData.length) {
                            return <div className="mt-3 text-sm text-slate-600">Belum ada data pada range ini.</div>;
                          }

                          return (
                            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
                              <div className="h-72 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                                    <Tooltip
                                      formatter={(value, name, props) => {
                                        if (name === "kedatangan") return [value, "Kedatangan"];
                                        if (name === "istirahat") return [value, "Istirahat"];
                                        if (name === "pulang") return [value, "Pulang"];
                                        return [value, name];
                                      }}
                                      labelFormatter={(label) => `Tanggal: ${label}`}
                                    />
                                    <Legend
                                      formatter={(value) => {
                                        if (value === "kedatangan") return "Kedatangan";
                                        if (value === "istirahat") return "Istirahat";
                                        if (value === "pulang") return "Pulang";
                                        return value;
                                      }}
                                    />
                                    {events.includes("kedatangan") ? <Bar dataKey="kedatangan" stackId="a" fill="#10B981" /> : null}
                                    {events.includes("istirahat") ? <Bar dataKey="istirahat" stackId="a" fill="#F59E0B" /> : null}
                                    {events.includes("pulang") ? <Bar dataKey="pulang" stackId="a" fill="#0EA5E9" /> : null}
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>

                              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-3">
                                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                                  <div className="font-semibold text-slate-900">Rata-rata jam</div>
                                  <div className="mt-1">Kedatangan: {chartData[chartData.length - 1]?.kedatangan_avg || "-"}</div>
                                  <div>Istirahat: {chartData[chartData.length - 1]?.istirahat_avg || "-"}</div>
                                  <div>Pulang: {chartData[chartData.length - 1]?.pulang_avg || "-"}</div>
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                                  <div className="font-semibold text-slate-900">Catatan</div>
                                  <div className="mt-1">Tooltip menampilkan total per event.</div>
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                                  <div className="font-semibold text-slate-900">Tips</div>
                                  <div className="mt-1">Perkecil range untuk melihat tren lebih jelas.</div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">Status Absensi Hari Ini</div>
                          <div className="mt-1 text-sm text-slate-600">Cek apakah kamu sudah melakukan absensi hari ini.</div>
                        </div>
                        <button
                          type="button"
                          onClick={loadTodayStatus}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-50"
                          disabled={isTodayStatusLoading}
                        >
                          <RefreshCcw className="h-4 w-4" />
                          Refresh
                        </button>
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Tanggal</div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">{todayStatus?.date || new Date().toLocaleDateString()}</div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Status</div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">
                            {isTodayStatusLoading ? "Memuat..." : todayStatus?.has_attendance ? "Sudah absen" : "Belum absen"}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                          <div className="text-xs font-medium text-slate-500">Waktu pertama</div>
                          <div className="mt-1 text-sm font-semibold text-slate-900">
                            {todayStatus?.first_scanned_at ? new Date(todayStatus.first_scanned_at).toLocaleTimeString() : "-"}
                          </div>
                        </div>
                      </div>

                      {(() => {
                        const isSunday = !!todayStatus?.is_sunday;
                        const has = !!todayStatus?.has_attendance;
                        const notice = todayStatus?.notice || "";
                        const windowStatus = todayStatus?.window_status || "";

                        const msg = notice || (isSunday ? "Hari Minggu libur." : has ? "Terima kasih, absensi hari ini sudah tercatat." : "Harap absen hari ini.");

                        const cls =
                          isSunday || has
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : windowStatus === "open"
                            ? "border-sky-200 bg-sky-50 text-sky-800"
                            : "border-amber-200 bg-amber-50 text-amber-800";

                        return <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${cls}`}>{msg}</div>;
                      })()}
                    </>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Quick actions</div>
                  <div className="mt-2 text-sm text-slate-600">Aksi cepat.</div>
                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={() => navigateToKey("absensi")}
                      className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      Ke Absensi
                    </button>
                    {user?.role === "admin" ? (
                      <button
                        type="button"
                        onClick={() => navigateToKey("pegawai")}
                        className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
                      >
                        Kelola Pegawai
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur sm:hidden">
          <div className={`mx-auto grid max-w-6xl px-2 py-2 ${visibleNavItems.length === 3 ? "grid-cols-4" : "grid-cols-5"}`}>
            {visibleNavItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const isActive = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigateToKey(item.key)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-semibold transition ${
                    isActive ? "text-slate-900" : "text-slate-500"
                  }`}
                >
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-2xl transition ${
                      isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="leading-none">{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onLogout}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-semibold text-slate-500 transition"
            >
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-700">
                <LogOut className="h-5 w-5" />
              </span>
              <span className="leading-none">Logout</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}