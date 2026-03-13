import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const params = new URLSearchParams(window.location.search);
    const qrCode = params.get("code") || "";
    const qrEvent = params.get("event") || "";

    (async () => {
      try {
        const res = await fetch("/auth/me", {
          headers: {
            "X-Requested-With": "XMLHttpRequest",
          },
        });
        if (!isMounted) return;
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.ok) {
          if (qrCode) {
            navigate(`/dashboard/absensi?code=${encodeURIComponent(qrCode)}&event=${encodeURIComponent(qrEvent)}`, {
              replace: true,
            });
          } else {
            navigate("/dashboard", { replace: true });
          }
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const params = new URLSearchParams(window.location.search);
    const qrCode = params.get("code") || "";
    const qrEvent = params.get("event") || "";

    try {
      setIsSubmitting(true);

      setError("");
      const csrf = document
        .querySelector('meta[name="csrf-token"]')
        ?.getAttribute("content");

      const res = await fetch("/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(csrf ? { "X-CSRF-TOKEN": csrf } : {}),
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ email, password, remember }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Login gagal.");
        return;
      }

      if (!data?.ok) {
        if (data?.action === "verify_required" || data?.verified === "no") {
          navigate("/verified", { replace: true });
          return;
        }

        if (data?.action === "inactive") {
          navigate("/inactive", { replace: true });
          return;
        }

        setError(data?.message || "Login gagal.");
        return;
      }

      if (data?.csrf_token) {
        document
          .querySelector('meta[name="csrf-token"]')
          ?.setAttribute("content", data.csrf_token);
      }

      if (qrCode) {
        navigate(`/dashboard/absensi?code=${encodeURIComponent(qrCode)}&event=${encodeURIComponent(qrEvent)}`, {
          replace: true,
        });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-white">
      <div className="mx-auto grid min-h-dvh max-w-6xl grid-cols-1 lg:grid-cols-2">
        <div className="relative hidden overflow-hidden lg:block">
          <img
            src="/img/logo/logo-brand.png"
            alt="ASTAKIRA MEDIA"
            className="absolute inset-0 h-full w-full object-cover opacity-15"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-900/60" />
          <div className="relative flex h-full flex-col justify-end p-10">
            <div className="text-white">
              <div className="text-3xl font-semibold tracking-tight">ASTAKIRA MEDIA</div>
              <div className="mt-2 max-w-md text-sm leading-relaxed text-white/80">
                Silakan masuk untuk melanjutkan ke sistem.
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-10">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-3">
              <img
                src="/img/logo/logo-brand.png"
                alt="ASTAKIRA MEDIA"
                className="h-12 w-12 rounded-lg object-contain ring-1 ring-slate-200"
              />
              <div>
                <div className="text-xl font-semibold tracking-tight text-slate-900">
                  ASTAKIRA MEDIA
                </div>
                <div className="text-sm text-slate-500">Masuk ke akun Anda</div>
              </div>
            </div>

            <form
              onSubmit={onSubmit}
              className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="space-y-4">
                {error ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                ) : null}
                <div>
                  <label className="block text-sm font-medium text-slate-700">Email</label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      inputMode="email"
                      placeholder="Masukkan email"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Password</label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type="password"
                      autoComplete="current-password"
                      placeholder="Masukkan password"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 outline-none ring-slate-200 transition focus:ring-4"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-slate-900"
                    />
                    Ingat saya
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Memproses..." : "Masuk"}
                </button>
              </div>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500">
              {new Date().getFullYear()} ASTAKIRA MEDIA
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}