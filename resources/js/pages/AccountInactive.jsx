import { CircleSlash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function AccountInactive() {
  const navigate = useNavigate();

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
                Akun kamu saat ini dinonaktifkan.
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
                <div className="text-sm text-slate-500">Akun nonaktif</div>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 ring-1 ring-red-200">
                  <CircleSlash2 className="h-5 w-5 text-red-700" />
                </div>
                <div>
                  <div className="text-base font-semibold text-slate-900">Akun dinonaktifkan</div>
                  <div className="mt-1 text-sm leading-relaxed text-slate-600">
                    Kamu tidak bisa login karena status akun <span className="font-semibold">nonaktif</span>. Silakan hubungi admin untuk mengaktifkan kembali akun.
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/login", { replace: true })}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Kembali ke Login
                </button>
              </div>
            </div>

            <div className="mt-6 text-center text-xs text-slate-500">
              {new Date().getFullYear()} ASTAKIRA MEDIA
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
