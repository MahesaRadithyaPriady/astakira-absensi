import { useEffect, useMemo, useRef, useState } from "react";
import AOS from "aos";
import "aos/dist/aos.css";
import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Moon,
  MapPin,
  Mail,
  Phone,
  Sun,
  Sparkles,
  Target,
} from "lucide-react";

export default function Landing() {
  const [activeHref, setActiveHref] = useState("#hero");
  const [theme, setTheme] = useState("light");
  const navRef = useRef(null);
  const navLinkRefs = useRef(new Map());
  const [activeIndicator, setActiveIndicator] = useState({ left: 0, width: 0, ready: false });

  useEffect(() => {
    AOS.init({
      once: true,
      duration: 650,
      easing: "ease-out-cubic",
      offset: 80,
    });

    return () => {
      AOS.refreshHard();
    };
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("am-theme");
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
    const next = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("am-theme", theme);
  }, [theme]);

  useEffect(() => {
    const el = document.documentElement;
    const prev = el.style.scrollBehavior;
    el.style.scrollBehavior = "smooth";
    return () => {
      el.style.scrollBehavior = prev;
    };
  }, []);

  useEffect(() => {
    const applyFromHash = () => {
      const hash = window.location.hash;
      if (hash) setActiveHref(hash);
    };

    applyFromHash();
    window.addEventListener("hashchange", applyFromHash);
    return () => window.removeEventListener("hashchange", applyFromHash);
  }, []);


  const navLinks = useMemo(
    () => [
      { href: "#hero", label: "Home" },
      { href: "#team", label: "Team" },
      { href: "#pendiri", label: "Pendiri" },
      { href: "#visi", label: "Visi" },
      { href: "#misi", label: "Misi" },
      { href: "#skill", label: "Skill" },
      { href: "#tech", label: "Tech" },
      { href: "#harga", label: "Harga" },
      { href: "#berbisnis", label: "Berbisnis Dengan Kami" },
    ],
    []
  );

  const skills = useMemo(
    () => [
      { label: "Web Development", value: 92 },
      { label: "UI/UX Website", value: 90 },
      { label: "Landing Page Conversion", value: 88 },
      { label: "SEO Dasar", value: 86 },
      { label: "Maintenance & Support", value: 84 },
    ],
    []
  );

  useEffect(() => {
    const navEl = navRef.current;
    const linkEl = navLinkRefs.current.get(activeHref);
    if (!navEl || !linkEl) return;

    const update = () => {
      const navRect = navEl.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      const left = linkRect.left - navRect.left;
      const width = linkRect.width;
      setActiveIndicator({ left, width, ready: true });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(navEl);
    ro.observe(linkEl);
    window.addEventListener("resize", update);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [activeHref]);

  useEffect(() => {
    const ids = navLinks
      .map((l) => l.href)
      .filter((h) => h.startsWith("#"))
      .map((h) => h.slice(1));

    const sectionEls = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!sectionEls.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0));

        if (!visible.length) return;
        const id = visible[0].target.id;
        if (id) setActiveHref(`#${id}`);
      },
      {
        root: null,
        threshold: [0.2, 0.35, 0.5, 0.65],
        rootMargin: "-20% 0px -65% 0px",
      }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navLinks]);

  return (
    <div className="min-h-dvh bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <a href="#hero" className="flex items-center gap-3" data-aos="fade-down">
            <img
              src="/img/logo/logo-brand.png"
              alt="ASTAKIRA MEDIA"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200 dark:ring-slate-800"
            />
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight">ASTAKIRA MEDIA</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Jasa Pembuatan Website</div>
            </div>
          </a>

          <nav ref={navRef} className="relative hidden items-center gap-6 md:flex">
            {navLinks.map((l) => {
              const isActive = activeHref === l.href;
              return (
                <a
                  key={l.href}
                  href={l.href}
                  ref={(el) => {
                    if (el) navLinkRefs.current.set(l.href, el);
                    else navLinkRefs.current.delete(l.href);
                  }}
                  onClick={() => setActiveHref(l.href)}
                  className={
                    "relative text-sm font-semibold transition " +
                    (isActive
                      ? "text-slate-900 dark:text-slate-100"
                      : "text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100")
                  }
                >
                  {l.label}
                </a>
              );
            })}

            <div
              className={
                "pointer-events-none absolute -bottom-1 h-0.5 rounded-full bg-slate-900 dark:bg-slate-100 transition-[left,width,opacity] duration-300 ease-out" +
                (activeIndicator.ready ? " opacity-100" : " opacity-0")
              }
              style={{ left: activeIndicator.left, width: activeIndicator.width }}
            />
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900"
              aria-label={theme === "dark" ? "Ubah ke mode siang" : "Ubah ke mode malam"}
              title={theme === "dark" ? "Mode Siang" : "Mode Malam"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <a
              href="#berbisnis"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Konsultasi
            </a>
          </div>
        </div>
      </header>

      <section id="hero" className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" />

          <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full am-hero-blob" />
          <div className="absolute -bottom-52 -right-40 h-[560px] w-[560px] rounded-full am-hero-blob opacity-70" />

          <div className="absolute inset-0 am-hero-pattern-grid" />
          <div className="absolute inset-0 am-hero-pattern-dots" />

          <div className="absolute left-8 top-24 h-28 w-28 rounded-full am-glass-circle am-float" />
          <div className="absolute right-10 top-28 h-36 w-36 rounded-full am-glass-circle am-float-slow" />
          <div className="absolute bottom-16 left-12 h-20 w-20 rounded-full am-glass-circle am-drift" />

          <div className="absolute left-[12%] top-[18%] h-2.5 w-2.5 rounded-full bg-white/25 am-drift" />
          <div className="absolute left-[26%] top-[68%] h-3 w-3 rounded-full bg-emerald-300/35 am-float" />
          <div className="absolute left-[42%] top-[30%] h-2 w-2 rounded-full bg-sky-300/35 am-float-slow" />
          <div className="absolute right-[18%] top-[56%] h-2.5 w-2.5 rounded-full bg-white/20 am-drift" />
          <div className="absolute right-[28%] top-[22%] h-3 w-3 rounded-full bg-indigo-300/35 am-float" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/90" data-aos="fade-up">
                <Sparkles className="h-4 w-4" />
                Website murah. Berkualitas. Siap online.
              </div>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl" data-aos="fade-up" data-aos-delay="100">
                Website murah tapi berkualitas untuk bisnis kamu.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-white/75" data-aos="fade-up" data-aos-delay="150">
                ASTAKIRA MEDIA fokus membantu UMKM dan bisnis berkembang lewat website yang rapi, cepat, responsif, dan mudah dikelola. Cocok untuk company profile, landing page, sampai toko online sederhana.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#berbisnis"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Berbisnis Dengan Kami
                  <Briefcase className="h-4 w-4" />
                </a>
                <a
                  href="mailto:info@astakiramedia.com"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
                >
                  Hubungi Kami
                  <ChevronRight className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-xs font-semibold text-white/70">Fokus</div>
                  <div className="mt-1 text-sm font-semibold text-white">Website UMKM</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-xs font-semibold text-white/70">Output</div>
                  <div className="mt-1 text-sm font-semibold text-white">Website Siap Online</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-xs font-semibold text-white/70">Value</div>
                  <div className="mt-1 text-sm font-semibold text-white">Cepat & Terjangkau</div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl" data-aos="fade-left" data-aos-delay="150">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-white">Ringkasan Layanan</div>
                  <div className="mt-1 text-sm text-white/70">Solusi yang bisa dipilih sesuai kebutuhan.</div>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-white">
                  <BarChart3 className="h-6 w-6" />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                {["Website company profile", "Landing page promosi", "Toko online sederhana", "Desain responsif (mobile-friendly)", "Maintenance & update"].map((x) => (
                  <div key={x} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      {x}
                    </div>
                    <BadgeCheck className="h-4 w-4 text-white/70" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="team" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" data-aos="fade-up">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">REKAN TEAM</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Tim yang membantu project kamu</div>
            <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Mulai dari analisis, backend, frontend, sampai UI/UX.</div>
          </div>

          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-aos="fade-up" data-aos-delay="150">
              {[
                { name: "Rahadi Rahman", role: "Project Manager & System Analis" },
                { name: "Adya Ahmad Pramudya", role: "Backend Web Developer" },
                { name: "Azriel Anwar", role: "Frontend Web Developer" },
                { name: "Rayhan Hanif Fauzy", role: "UI / UX" },
              ].map((m, idx) => (
                <div
                  key={m.name}
                  className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  data-aos="fade-up"
                  data-aos-delay={150 + idx * 80}
                >
                  <span
                    className={
                      "pointer-events-none absolute hidden h-px w-4 bg-slate-200 dark:bg-slate-800 sm:block top-1/2 -translate-y-1/2 " +
                      (idx % 2 === 0 ? "-right-4" : "-left-4")
                    }
                    aria-hidden="true"
                  />

                  <span
                    className={
                      "pointer-events-none absolute hidden w-px bg-slate-200 dark:bg-slate-800 sm:block left-1/2 -translate-x-1/2 " +
                      (idx < 2 ? "-bottom-4 h-4" : "-top-4 h-4")
                    }
                    aria-hidden="true"
                  />

                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{m.name}</div>
                  <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{m.role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pendiri" className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/20" data-aos="fade-up">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">PENDIRI</div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Mahesa Radithya Priady</div>
              <div className="mt-2 text-sm font-semibold text-slate-500 dark:text-slate-400">Founder / CEO</div>
            </div>

            <div className="lg:col-span-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="150">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pesan</div>
                <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  “Semua Aktifitas Akan Mudah Dengan Bantuan Digitalisasi”
                </div>
                <div className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Fokus kami adalah membantu bisnis punya solusi digital yang sederhana, jelas, dan benar-benar kepakai di operasional.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="visi" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" data-aos="fade-up">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">VISI</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Membantu yang belum digital menjadi digital.</div>
            <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Kami percaya setiap bisnis layak punya sistem digital yang rapi, mudah dipakai, dan siap berkembang.
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="150">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900">
                  <Target className="h-6 w-6" />
                </div>
                <div className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Fokus pada dampak</div>
                <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">Digitalisasi harus mempermudah operasional dan membantu target bisnis tercapai.</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="250">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Terukur & rapi</div>
                <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">Data dan proses terdokumentasi, pelaporan jelas, dan hasil mudah dipantau.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="misi" className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/20" data-aos="fade-up">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">MISI</div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Website yang cepat jadi, rapi, dan sesuai budget.</div>
              <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Mulai dari konsultasi kebutuhan, desain, sampai publish.</div>
            </div>
            <div className="lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  "Membuat website company profile yang terlihat profesional.",
                  "Membangun landing page untuk promosi/iklan yang lebih efektif.",
                  "Membuat toko online sederhana untuk katalog & order.",
                  "Maintenance ringan: update konten dan perbaikan kecil.",
                ].map((x, idx) => (
                  <div
                    key={x}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    data-aos="fade-up"
                    data-aos-delay={150 + idx * 80}
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{x}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="quote" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" data-aos="fade-up">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">QUOTE</div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                “Website yang bagus bukan yang mahal, tapi yang jelas, cepat, dan menghasilkan.”
              </div>
              <div className="mt-3 text-sm text-slate-600 dark:text-slate-300">Kami bantu kamu punya website yang terlihat profesional tanpa biaya berlebihan.</div>
            </div>
            <div className="grid place-items-center rounded-3xl bg-slate-900 px-8 py-7 text-white dark:bg-slate-50 dark:text-slate-900">
              <div className="text-sm font-semibold">ASTAKIRA MEDIA</div>
              <div className="mt-1 text-xs text-white/70">Website Partner</div>
            </div>
          </div>
        </div>
      </section>

      <section id="skill" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" data-aos="fade-up">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">SKILL</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Keahlian yang kami bawa</div>
            <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Kombinasi strategi dan eksekusi teknis untuk menghasilkan solusi digital end-to-end.
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="150">
              {skills.map((s) => (
                <div key={s.label}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{s.label}</div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{s.value}%</div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-slate-900 dark:bg-slate-100" style={{ width: `${s.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="tech" className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/20" data-aos="fade-up">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">TECH</div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Teknologi yang kami gunakan</div>
              <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Stack yang stabil untuk website dan sistem internal bisnis.</div>
            </div>

            <div className="lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-aos="fade-up" data-aos-delay="150">
                {["Laravel", "PostgreSQL", "Node.js", "Next.js", "Firebase"].map((x, idx) => (
                  <div
                    key={x}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    data-aos="fade-up"
                    data-aos-delay={150 + idx * 60}
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{x}</div>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="harga" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" data-aos="fade-up">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">HARGA</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Mulai dari harga terjangkau</div>
            <div className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Harga bisa menyesuaikan kebutuhan dan request client.</div>
          </div>

          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" data-aos="fade-up" data-aos-delay="150">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="150">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mulai dari</div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">100Rb</div>
                <div className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Non Database</div>
                <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">Cocok untuk landing page sederhana / profil + garansi maintenance 1 tahun.</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="230">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mulai dari</div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">500Rb - 2JT</div>
                <div className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Database</div>
                <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">Cocok untuk form, admin sederhana, dan data + garansi maintenance 1 tahun.</div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900" data-aos="fade-up" data-aos-delay="310">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Custom</div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Request</div>
                <div className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Sesuai kebutuhan</div>
                <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">Harga tergantung fitur & kompleksitas request client + garansi maintenance 1 tahun.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="berbisnis" className="border-t border-slate-200 bg-slate-900">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-white/70">BERBISNIS DENGAN KAMI</div>
              <div className="mt-2 text-3xl font-semibold tracking-tight text-white">Siap berkolaborasi?</div>
              <div className="mt-3 text-sm leading-relaxed text-white/75">
                Ceritakan kebutuhan website kamu. Kami bantu pilih solusi yang pas: company profile, landing page, atau toko online sederhana.
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href="mailto:info@astakiramedia.com"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <Mail className="h-4 w-4" />
                  info@astakiramedia.com
                </a>
                <a
                  href="https://wa.me/6285722450920"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
                >
                  <Phone className="h-4 w-4" />
                  085722450920
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <div className="text-sm font-semibold text-white">Yang kamu dapatkan</div>
              <div className="mt-5 space-y-3">
                {[
                  "Diskusi kebutuhan website + estimasi timeline",
                  "Desain rapi, responsive, dan mudah dipakai",
                  "Website siap online + revisi seperlunya",
                  "Garansi maintenance 1 tahun",
                ].map((x) => (
                  <div key={x} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-300" />
                    <div className="text-sm font-semibold text-white">{x}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/img/logo/logo-brand.png"
                  alt="ASTAKIRA MEDIA"
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-xl object-contain ring-1 ring-slate-200 dark:ring-slate-800"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">ASTAKIRA MEDIA</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Jasa Pembuatan Website</div>
                </div>
              </div>
              <div className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                Jasa pembuatan website murah tapi berkualitas: rapi, cepat, responsif, dan siap online.
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Menu</div>
              <div className="mt-3 space-y-2 text-sm">
                {navLinks.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    className="block font-semibold text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Layanan</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {["Digitalisasi", "Website", "System", "Dashboard", "UI/UX"].map((x) => (
                  <div key={x} className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <div className="font-semibold">{x}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Kontak</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <a
                    className="font-semibold hover:text-slate-900 dark:hover:text-slate-100"
                    href="mailto:info@astakiramedia.com"
                  >
                    info@astakiramedia.com
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <a
                    className="font-semibold hover:text-slate-900 dark:hover:text-slate-100"
                    href="https://wa.me/6285722450920"
                    target="_blank"
                    rel="noreferrer"
                  >
                    WA 085722450920
                  </a>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                  <div className="font-semibold leading-relaxed">
                    Jl. Ciakar, Perum Grand Mutiara Blok E-55, Kec. Cibeureum,
                    <br />
                    Kota Tasikmalaya, Jawa Barat 46196
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 border-t border-slate-200 pt-6 dark:border-slate-800 sm:flex-row">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{new Date().getFullYear()} ASTAKIRA MEDIA. All rights reserved.</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
