"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { formatDuration, formatMoney } from "@/lib/format";
import {
  ART_LAYER,
  ArrowIcon,
  BlocksArt,
  CARD_LAYER,
  CTA_LAYERS,
  Coin,
  Coneflower,
  HERO_LAYERS,
  HeroCoin,
  MeadowCanvas,
  Pollen,
  ROSE_PALETTE,
  ReminderQueueViz,
  STRAW_COLORS,
  SlotLockViz,
  TempleArt,
  VaultArt,
  clamp,
  mixHex,
} from "@/components/landing/meadow-artwork";
import {
  ChromeSlotDock,
  EnginePrismCarousel,
} from "@/components/landing/ShowcaseWidgets";
import "@/components/landing/slotwise-landing.css";

export interface DemoShopSnapshot {
  name: string;
  slug: string;
  address: string;
  timezone: string;
  bufferMinutes: number;
  cancellationWindowHours: number;
  services: Array<{
    id: string;
    name: string;
    durationMinutes: number;
    priceCents: number;
    depositCents: number;
  }>;
  staff: Array<{
    id: string;
    name: string;
    roleTitle: string;
  }>;
}

const USE_CASES = [
  {
    id: "booking",
    title: "Public booking",
    body: "Customers pick a service, choose a specific specialist or first available opening, view live timezone-safe slots, and lock their time with a deposit.",
    actionLabel: "Open demo booking",
    actionType: "link" as const,
    art: "temple" as const,
  },
  {
    id: "calendar",
    title: "Owner calendar",
    body: "Track today's appointments, inspect side-by-side staff columns with breaks and days off, mark visits completed or no-show, and edit services or hours.",
    actionLabel: "Open demo dashboard",
    actionType: "demo-login" as const,
    art: "blocks" as const,
  },
  {
    id: "deposits",
    title: "Private manage link",
    body: "Every booking generates a private token URL. Customers reschedule or cancel online while the server enforces your cancellation cutoff to refund or keep the deposit.",
    actionLabel: "Read how rules work",
    actionType: "hash" as const,
    actionHref: "#faq",
    art: "vault" as const,
  },
];

const FAQS = [
  {
    q: "How does Slotwise prevent double bookings?",
    a: "When a booking is submitted, Slotwise writes minute-level rows into a StaffTimeBlock table with a composite unique constraint on (staffId, blockStartMinute) inside a Prisma transaction. If two customers submit the same slot simultaneously, SQLite rejects the collision and returns a clean 409 conflict message. When 'First available' is chosen, the server automatically retries another free staff member.",
  },
  {
    q: "Are real credit cards charged in the demo?",
    a: "No. Unless STRIPE_SECRET_KEY and NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY are set in .env, Slotwise runs in Demo Payment Mode. Deposits and refunds are recorded locally with demo_dep_* references so you can test the entire booking and cancellation flow without payment keys.",
  },
  {
    q: "How are timezones and daylight saving changes handled?",
    a: "Availability is computed in the shop's IANA timezone using Luxon. Candidate start times step in elapsed UTC milliseconds rather than naive wall-clock loops, skipping nonexistent spring-forward hours and labelling repeated fall-back hours with zone abbreviations (such as PDT vs PST).",
  },
  {
    q: "How do confirmation and reminder emails work?",
    a: "Confirming or rescheduling creates PENDING records in the Reminder table for immediate confirmation, 24-hour, and 2-hour alerts. Running the local worker (via the dashboard button or npm run reminders:run) marks due rows SENT with a [DEMO EMAIL STUB] trail rather than sending live SMTP emails.",
  },
  {
    q: "What is included in the seeded demo shop?",
    a: "The database seeds one fictional business—Bramwell Barber Shop (/b/bramwell-barber) in America/Los_Angeles—with three barbers, four services, weekly shifts, lunch breaks, a day off, and sample bookings across today, yesterday, and tomorrow. Demo owner sign-in is owner@demo.slotwise.app / demo-barber-login.",
  },
];

const PERIODS = [
  { months: 3, label: "3M" },
  { months: 6, label: "6M" },
  { months: 12, label: "1Y" },
  { months: 24, label: "2Y" },
];

const CHART_POINTS = 49;
const AVG_SERVICE_PRICE = 45;
const AVG_DEPOSIT = 15;

function buildRevenueSeries(
  weeklyBookings: number,
  months: number,
  remindersOn: boolean
) {
  const weeksTotal = months * 4.333;
  const noShowWithoutDeposit = 0.14;
  const noShowWithDeposit = remindersOn ? 0.03 : 0.05;

  const withSlotwise: number[] = [];
  const withoutDeposits: number[] = [];

  for (let i = 0; i < CHART_POINTS; i++) {
    const elapsedWeeks = (weeksTotal * i) / (CHART_POINTS - 1);
    const totalBookings = weeklyBookings * elapsedWeeks;

    // Without deposits, missed slots earn $0
    const walkinRev = totalBookings * (1 - noShowWithoutDeposit) * AVG_SERVICE_PRICE;
    // With Slotwise deposits, fewer customers no-show and late no-shows forfeit their held deposit
    const slotwiseRev =
      totalBookings * (1 - noShowWithDeposit) * AVG_SERVICE_PRICE +
      totalBookings * noShowWithDeposit * AVG_DEPOSIT;

    withSlotwise.push(slotwiseRev);
    withoutDeposits.push(walkinRev);
  }

  return { withSlotwise, withoutDeposits };
}

function formatUSD(v: number): string {
  return (
    "$" +
    Math.round(v).toLocaleString("en-US", {
      maximumFractionDigits: 0,
    })
  );
}

function formatMonthsLabel(m: number): string {
  if (m <= 0) return "Today";
  if (m % 12 === 0) return m === 12 ? "1 year" : `${m / 12} years`;
  return m === 1 ? "1 month" : `${m} months`;
}

function isEmailValid(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

const useIsoLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

export function SlotwiseLanding({ shop }: { shop: DemoShopSnapshot }) {
  const router = useRouter();
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const emailRef = React.useRef<HTMLInputElement | null>(null);

  const reduced = false;
  const [introPlay, setIntroPlay] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [activeSec, setActiveSec] = React.useState<string | null>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [tab, setTab] = React.useState(0);
  const [ucPaused, setUcPaused] = React.useState(false);
  const [faqOpen, setFaqOpen] = React.useState<number | null>(0);
  const [demoLoading, setDemoLoading] = React.useState(false);

  // Deposit estimator calculator state
  const [weeklyBookings, setWeeklyBookings] = React.useState(60);
  const [months, setMonths] = React.useState(12);
  const [remindersOn, setRemindersOn] = React.useState(true);
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);

  const targetSeries = React.useMemo(
    () => buildRevenueSeries(weeklyBookings, months, remindersOn),
    [weeklyBookings, months, remindersOn]
  );
  const [series, setSeries] = React.useState(targetSeries);
  const seriesRef = React.useRef(series);
  seriesRef.current = series;

  // Quick-start signup form state
  const [email, setEmail] = React.useState("");
  const [formState, setFormState] = React.useState<"idle" | "error">("idle");
  const [formNote, setFormNote] = React.useState("");

  const chartId = "swcalc" + React.useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useIsoLayoutEffect(() => {
    setIntroPlay(true);
  }, []);

  // Ref-based sentinel observer for sticky navbar background (zero scroll listeners)
  React.useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setScrolled(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Track active section in viewport
  React.useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const secs = Array.from(el.querySelectorAll("[data-sec]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSec((entry.target as HTMLElement).dataset.sec ?? null);
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  // Ref-based reveal observer (never hides content at opacity 0; gently glides sections into place)
  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el || reduced || typeof IntersectionObserver === "undefined") return;
    const items = Array.from(el.querySelectorAll("[data-rv]")) as HTMLElement[];
    const below = items.filter((n) => n.getBoundingClientRect().top > window.innerHeight * 0.96);
    below.forEach((n) => n.classList.add("lml-pre"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const node = entry.target as HTMLElement;
          node.classList.add("lml-rv");
          node.classList.remove("lml-pre");
          io.unobserve(node);
        }
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0 }
    );
    below.forEach((n) => io.observe(n));
    return () => {
      io.disconnect();
      below.forEach((n) => n.classList.remove("lml-pre"));
    };
  }, [reduced]);

  // Smooth chart tween when slider/period changes
  React.useEffect(() => {
    if (reduced) {
      setSeries(targetSeries);
      return;
    }
    const from = seriesRef.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = clamp((now - t0) / 460, 0, 1);
      const e = 1 - Math.pow(1 - k, 3);
      setSeries({
        withSlotwise: targetSeries.withSlotwise.map(
          (v, i) => (from.withSlotwise[i] ?? v) + (v - (from.withSlotwise[i] ?? v)) * e
        ),
        withoutDeposits: targetSeries.withoutDeposits.map(
          (v, i) =>
            (from.withoutDeposits[i] ?? v) + (v - (from.withoutDeposits[i] ?? v)) * e
        ),
      });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [targetSeries, reduced]);

  const onHeroMove = (e: React.PointerEvent) => {
    if (reduced || e.pointerType === "touch") return;
    const el = stageRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--lml-px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--lml-py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };

  const onHeroLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--lml-px", "0");
    el.style.setProperty("--lml-py", "0");
  };

  async function handleDemoOwnerLogin() {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        credentials: "same-origin",
      });
      if (res.ok) {
        window.location.assign("/dashboard");
        return;
      }
      window.location.assign("/login");
    } catch {
      window.location.assign("/login");
    } finally {
      setDemoLoading(false);
    }
  }

  function scrollToSection(href: string, e: React.MouseEvent) {
    setMenuOpen(false);
    if (!href.startsWith("#")) return;
    const id = href.slice(1);
    const ucIndex = USE_CASES.findIndex((u) => u.id === id);
    const targetSec = ucIndex >= 0 ? "use-cases" : id;
    const targetEl = rootRef.current?.querySelector(`[data-sec="${targetSec}"]`);
    if (!targetEl) return;
    e.preventDefault();
    if (ucIndex >= 0) {
      setTab(ucIndex);
      setUcPaused(true);
    }
    targetEl.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (targetSec === "join") {
      window.setTimeout(() => emailRef.current?.focus({ preventScroll: true }), reduced ? 0 : 650);
    }
  }

  function handleQuickSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!isEmailValid(email)) {
      setFormState("error");
      setFormNote("Enter a valid email address to start your shop account.");
      return;
    }
    setFormState("idle");
    setFormNote("");
    router.push(`/signup?email=${encodeURIComponent(email.trim())}`);
  }

  // Palette derivations (Rose variant from the 21st.dev template)
  const pal = ROSE_PALETTE;
  const meadowColors = { flowers: pal.flowers, sky: pal.sky[2], straw: STRAW_COLORS };
  const cardColors = { flowers: pal.flowers, sky: pal.wash, straw: STRAW_COLORS };
  const metal = pal.metal;
  const tint = pal.flowers[2];
  const clay = [
    "#ffffff",
    mixHex(pal.wash2, pal.wash, 0.6),
    mixHex(pal.wash, pal.flowers[3], 0.45),
    mixHex(pal.flowers[3], pal.flowers[2], 0.5),
  ];
  const flowerPal = {
    petal: [
      mixHex(pal.flowers[2], pal.flowers[1], 0.35),
      pal.flowers[3],
      mixHex(pal.flowers[4], pal.flowers[3], 0.3),
    ],
    stem: ["#7d8f49", "#46562a"],
    cone: ["#f2b45c", "#a8521f", "#4c2311"],
  };
  const leaf = ["#a7c46a", "#5c7a32"];

  // Calculator SVG geometry
  const CW = 600;
  const CH = 260;
  const lo = 0;
  const hi = Math.max(
    series.withSlotwise[series.withSlotwise.length - 1],
    series.withoutDeposits[series.withoutDeposits.length - 1],
    1000
  );
  const sx = (i: number) => (i / (CHART_POINTS - 1)) * CW;
  const sy = (v: number) => CH - 14 - ((v - lo) / Math.max(1, hi - lo)) * (CH - 44);
  const linePath = (arr: number[]) =>
    arr.map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join("");
  const slotwisePath = linePath(series.withSlotwise);
  const walkinPath = linePath(series.withoutDeposits);
  const areaPath = `${slotwisePath}L${CW} ${CH}L0 ${CH}Z`;

  const finalSlotwise = targetSeries.withSlotwise[targetSeries.withSlotwise.length - 1];
  const finalWalkin = targetSeries.withoutDeposits[targetSeries.withoutDeposits.length - 1];
  const protectedGain = finalSlotwise - finalWalkin;
  const sliderFill = `${(((weeklyBookings - 10) / (400 - 10)) * 100).toFixed(1)}%`;

  const onChartMove = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setHoverIdx(
      Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * (CHART_POINTS - 1))
    );
  };

  const navLinks = [
    { label: "Overview", href: "#product" },
    { label: "Booking", href: "#booking" },
    { label: "Calendar", href: "#calendar" },
    { label: "Estimator", href: "#calculator" },
    { label: "FAQ", href: "#faq" },
  ];

  const isNavCurrent = (href: string) => {
    const id = href.slice(1);
    const ucIdx = USE_CASES.findIndex((u) => u.id === id);
    if (ucIdx >= 0) return activeSec === "use-cases" && tab === ucIdx;
    return activeSec === id;
  };

  return (
    <div
      ref={rootRef}
      className="lml-root"
      data-intro={introPlay ? "play" : "off"}
    >
      <div ref={sentinelRef} className="lml-sentinel" aria-hidden="true" />

      {/* ---------------------------------------------------------------- Sticky Navbar */}
      <header className="lml-nav" data-scrolled={scrolled || menuOpen ? "true" : "false"}>
        <div className="lml-wrap">
          <div className="lml-navin">
            <a
              href="#top"
              className="lml-brand"
              onClick={(e) => {
                e.preventDefault();
                setMenuOpen(false);
                window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
              }}
            >
              <Logo size={24} />
              <span>Slotwise</span>
            </a>

            <nav className="lml-links" aria-label="Primary">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="lml-link"
                  aria-current={isNavCurrent(item.href) ? "true" : undefined}
                  onClick={(e) => scrollToSection(item.href, e)}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="lml-navend">
              <Link href="/login" className="lml-navsignin">
                Sign in
              </Link>
              <button
                type="button"
                onClick={handleDemoOwnerLogin}
                disabled={demoLoading}
                className="lml-btn"
              >
                {demoLoading ? "Opening…" : "Try live demo"}
              </button>
              <button
                type="button"
                className="lml-menu"
                aria-expanded={menuOpen}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((v) => !v)}
              >
                <span />
                <span />
              </button>
            </div>
          </div>

          <nav
            className="lml-drawer"
            data-open={menuOpen ? "true" : "false"}
            aria-label="Mobile"
            aria-hidden={!menuOpen}
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                tabIndex={menuOpen ? 0 : -1}
                onClick={(e) => scrollToSection(item.href, e)}
              >
                {item.label}
              </a>
            ))}
            <Link href="/login" tabIndex={menuOpen ? 0 : -1}>
              Owner sign in
            </Link>
            <Link href="/signup" tabIndex={menuOpen ? 0 : -1}>
              Create shop account
            </Link>
          </nav>
        </div>
      </header>

      {/* ---------------------------------------------------------------- Hero Stage */}
      <section id="top" className="lml-hero lml-sec" data-sec="top" aria-label="Introduction">
        <div className="lml-wrap">
          <div
            ref={stageRef}
            className="lml-stage"
            onPointerMove={onHeroMove}
            onPointerLeave={onHeroLeave}
          >
            <MeadowCanvas
              className="lml-layer lml-l0"
              layer={HERO_LAYERS[0]}
              seed={11}
              colors={meadowColors}
            />
            <MeadowCanvas
              className="lml-layer lml-l1"
              layer={HERO_LAYERS[1]}
              seed={23}
              colors={meadowColors}
            />
            <div className="lml-coins">
              <HeroCoin
                variant="a"
                metal={metal}
                tint={tint}
                popLabel="$18 deposit held"
                reduced={reduced}
              />
              <HeroCoin
                variant="b"
                metal={metal}
                tint={tint}
                popLabel="0 double-bookings"
                reduced={reduced}
              />
            </div>
            <MeadowCanvas
              className="lml-layer lml-l2"
              layer={HERO_LAYERS[2]}
              seed={37}
              colors={meadowColors}
            />
            {reduced ? null : <Pollen seed={5} count={16} />}

            <div className="lml-herocopy">
              <div className="lml-herobadge">
                <Logo size={32} />
              </div>
              <h1 className="lml-h1">
                Bookings Held
                <br />
                in Full Bloom
              </h1>
              <p className="lml-herosub">
                Online appointment booking, deposit holds, and staff calendars for
                local shops. Timezone-safe slots backed by minute-level SQLite locks.
              </p>
              <div className="lml-heroactions">
                <button
                  type="button"
                  onClick={handleDemoOwnerLogin}
                  disabled={demoLoading}
                  className="lml-btn lml-btn--lg"
                >
                  {demoLoading ? "Opening dashboard…" : "Try demo dashboard"}
                </button>
                <Link href={`/b/${shop.slug}`} className="lml-btn lml-btn--lg lml-btn--ghost">
                  Open booking page
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- What is Slotwise */}
      <section id="product" className="lml-sec lml-what" data-sec="product" aria-labelledby="lml-what-h">
        <div className="lml-wrap lml-whatgrid" data-rv>
          <div>
            <h2 id="lml-what-h" className="lml-h2">
              What is Slotwise?
            </h2>
            <a
              href="#features"
              className="lml-btn"
              onClick={(e) => scrollToSection("#features", e)}
            >
              See how it works
            </a>
          </div>
          <p className="lml-statement">
            Slotwise is an appointment and deposit app for barbershops, clinics,
            studios, and repair shops. Customers hold their slot with a deposit and
            manage changes from one private link.
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- 3-Card Feature Bento */}
      <section id="features" className="lml-sec" data-sec="features" aria-label="Core features">
        <div className="lml-wrap lml-feats">
          <article className="lml-feat lml-feat--bloom" data-rv>
            <h3>Deposits that hold the chair</h3>
            <Coneflower pal={flowerPal} className="lml-flower" />
            <div className="lml-cardcoin">
              <Coin metal={metal} tint={tint} k={0.7} side={-1} thick={0.2} />
            </div>
            <MeadowCanvas
              className="lml-cardmeadow"
              layer={CARD_LAYER}
              seed={41}
              colors={cardColors}
            />
            <p>
              Set a deposit per service. Early cancellations refund automatically;
              late cancellations inside your cutoff keep the deposit.
            </p>
          </article>

          <article className="lml-feat lml-feat--deep" data-rv>
            <h3>
              Zero double
              {"\n"}
              bookings
            </h3>
            <div className="lml-viz" style={{ color: pal.wash }}>
              <SlotLockViz />
            </div>
            <p>
              Every confirmed visit locks the staff member minute by minute in SQLite
              with unique constraints and chair buffers.
            </p>
          </article>

          <article className="lml-feat lml-feat--deep" data-rv>
            <h3>
              24h &amp; 2h
              {"\n"}
              reminders
            </h3>
            <div className="lml-viz" style={{ color: pal.wash }}>
              <ReminderQueueViz />
            </div>
            <p>
              Confirmation, 24-hour, and 2-hour email reminders are stored per booking
              and processed from the dashboard or CLI worker.
            </p>
          </article>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Chrome Slot-Token Dock */}
      <ChromeSlotDock />

      {/* ---------------------------------------------------------------- Use Cases */}
      <section id="use-cases" className="lml-sec" data-sec="use-cases" aria-labelledby="lml-uc-h">
        <div
          className="lml-wrap lml-uc"
          data-paused={ucPaused ? "true" : "false"}
          onPointerEnter={() => setUcPaused(true)}
          onPointerLeave={() => setUcPaused(false)}
        >
          <div className="lml-uchead" data-rv>
            <p className="lml-kicker">Slotwise in action</p>
            <h2 id="lml-uc-h" className="lml-h2">
              Three flows, one database
            </h2>
            <p className="lml-lede">
              Public slot selection, private customer manage links, and the owner
              calendar all read and write the exact same Prisma SQLite tables.
            </p>

            <div className="lml-tabs" role="tablist" aria-label="Slotwise flows">
              {USE_CASES.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  role="tab"
                  data-tab={i}
                  id={`lml-tab-${u.id}`}
                  aria-selected={tab === i}
                  aria-controls={`lml-panel-${u.id}`}
                  tabIndex={tab === i ? 0 : -1}
                  className="lml-tab"
                  onClick={() => setTab(i)}
                >
                  <span className="lml-tabn">{String(i + 1).padStart(2, "0")}</span>
                  <span className="lml-tabt">{u.title}</span>
                  <ArrowIcon />
                  <span
                    className="lml-tabbar"
                    onAnimationEnd={() => {
                      if (tab === i) setTab((i + 1) % USE_CASES.length);
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="lml-cards" data-rv>
            {USE_CASES.map((u, i) => (
              <article
                key={u.id}
                id={`lml-panel-${u.id}`}
                role="tabpanel"
                aria-labelledby={`lml-tab-${u.id}`}
                aria-hidden={tab !== i}
                className="lml-card"
                data-on={tab === i ? "true" : "false"}
              >
                <div className="lml-cardtext">
                  <h3>{u.title}</h3>
                  <p>{u.body}</p>
                  {u.actionType === "link" ? (
                    <Link
                      href={`/b/${shop.slug}`}
                      className="lml-more"
                      tabIndex={tab === i ? 0 : -1}
                    >
                      <span>
                        <ArrowIcon size={12} />
                      </span>
                      {u.actionLabel}
                    </Link>
                  ) : u.actionType === "demo-login" ? (
                    <button
                      type="button"
                      onClick={handleDemoOwnerLogin}
                      className="lml-more"
                      tabIndex={tab === i ? 0 : -1}
                    >
                      <span>
                        <ArrowIcon size={12} />
                      </span>
                      {demoLoading ? "Opening dashboard…" : u.actionLabel}
                    </button>
                  ) : (
                    <a
                      href={u.actionHref}
                      className="lml-more"
                      tabIndex={tab === i ? 0 : -1}
                      onClick={(e) => scrollToSection(u.actionHref ?? "#faq", e)}
                    >
                      <span>
                        <ArrowIcon size={12} />
                      </span>
                      {u.actionLabel}
                    </a>
                  )}
                </div>

                <div className="lml-artbox">
                  {u.art === "blocks" ? (
                    <BlocksArt c={clay} accent={pal.accent} />
                  ) : u.art === "vault" ? (
                    <VaultArt metal={metal} leaf={leaf} />
                  ) : (
                    <TempleArt c={clay} />
                  )}
                  <MeadowCanvas
                    className="lml-artmeadow"
                    layer={ART_LAYER}
                    seed={61 + i}
                    colors={cardColors}
                  />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Engine Telemetry Prism Carousel */}
      <EnginePrismCarousel
        cancellationWindowHours={shop.cancellationWindowHours}
        bufferMinutes={shop.bufferMinutes}
      />

      {/* ---------------------------------------------------------------- Deposit & No-Show Estimator */}
      <section id="calculator" className="lml-sec lml-calc" data-sec="calculator" aria-labelledby="lml-calc-h">
        <div className="lml-wrap">
          <div className="lml-calcbox" data-rv>
            <div>
              <p className="lml-kicker">Shop deposit estimator</p>
              <h2 id="lml-calc-h" className="lml-h2">
                Keep empty chairs paid
              </h2>
              <p className="lml-lede">
                Drag your weekly booking volume to compare revenue protected by
                deposit holds and reminders against no-deposit bookings.
              </p>

              <div className="lml-field">
                <div className="lml-fieldhead">
                  <label htmlFor={`${chartId}-amt`}>Weekly appointments</label>
                  <output className="lml-amount" htmlFor={`${chartId}-amt`}>
                    {weeklyBookings} / wk
                  </output>
                </div>
                <input
                  id={`${chartId}-amt`}
                  type="range"
                  className="lml-range"
                  min={10}
                  max={400}
                  step={5}
                  value={weeklyBookings}
                  aria-valuetext={`${weeklyBookings} weekly appointments`}
                  style={{ "--lml-fill": sliderFill } as React.CSSProperties}
                  onChange={(e) => setWeeklyBookings(Number(e.target.value))}
                />
                <div className="lml-ticks" aria-hidden="true">
                  <span>10 / wk</span>
                  <span>150 / wk</span>
                  <span>400 / wk</span>
                </div>
              </div>

              <div className="lml-field lml-row">
                <div>
                  <span className="lml-fieldlabel">Projection window</span>
                  <div className="lml-seg" role="group" aria-label="Projection window">
                    {PERIODS.map((p) => (
                      <button
                        key={p.months}
                        type="button"
                        aria-pressed={months === p.months}
                        onClick={() => setMonths(p.months)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <span className="lml-toggle">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={remindersOn}
                    aria-label="Include 24h reminders"
                    className="lml-switch"
                    onClick={() => setRemindersOn((v) => !v)}
                  />
                  24h reminders
                </span>
              </div>

              <dl className="lml-results">
                <div className="lml-result lml-result--hi">
                  <dt>Protected revenue ({formatMonthsLabel(months)})</dt>
                  <dd>{formatUSD(finalSlotwise)}</dd>
                </div>
                <div className="lml-result">
                  <dt>No-show loss avoided</dt>
                  <dd>+{formatUSD(protectedGain)}</dd>
                </div>
              </dl>

              <p className="lml-compare" aria-live="polite">
                Compared with <b>{formatUSD(finalWalkin)}</b> when appointments are
                booked without a deposit hold.
              </p>
            </div>

            <div className="lml-chartbox">
              <div className="lml-legend">
                <span>
                  <i />
                  With Slotwise deposits
                </span>
                <span>
                  <i className="lml-dash" />
                  No-deposit walk-ins
                </span>
              </div>

              <div
                className="lml-chart"
                onPointerMove={onChartMove}
                onPointerDown={onChartMove}
                onPointerLeave={() => setHoverIdx(null)}
              >
                <svg
                  viewBox={`0 0 ${CW} ${CH}`}
                  preserveAspectRatio="none"
                  className="lml-svg"
                  role="img"
                  aria-label={`Projected shop revenue for ${weeklyBookings} weekly appointments over ${formatMonthsLabel(months)}`}
                >
                  <defs>
                    <linearGradient id={`${chartId}a`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={pal.wash} stopOpacity="0.42" />
                      <stop offset="1" stopColor={pal.wash} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[0.25, 0.5, 0.75].map((g) => (
                    <path
                      key={g}
                      d={`M0 ${CH * g}H${CW}`}
                      stroke="rgba(255,255,255,.07)"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                  <path d={areaPath} fill={`url(#${chartId}a)`} />
                  <path
                    d={walkinPath}
                    fill="none"
                    stroke="rgba(255,255,255,.5)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={slotwisePath}
                    fill="none"
                    stroke={pal.wash}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  {hoverIdx !== null ? (
                    <path
                      d={`M${sx(hoverIdx)} 0V${CH}`}
                      stroke="rgba(255,255,255,.3)"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                </svg>

                <span className="lml-ylab" style={{ top: `${(sy(hi) / CH) * 100}%` }}>
                  {formatUSD(hi)}
                </span>
                <span className="lml-ylab lml-ylab--lo" style={{ top: `${(sy(0) / CH) * 100}%` }}>
                  $0
                </span>

                {hoverIdx !== null ? (
                  <>
                    <span
                      style={{
                        position: "absolute",
                        left: `${(hoverIdx / (CHART_POINTS - 1)) * 100}%`,
                        top: `${(sy(series.withSlotwise[hoverIdx]) / CH) * 100}%`,
                        width: 10,
                        height: 10,
                        margin: "-5px 0 0 -5px",
                        borderRadius: "50%",
                        background: "#ffffff",
                        boxShadow: `0 0 0 4px ${pal.accent}`,
                      }}
                    />
                    <div
                      className="lml-tip"
                      style={{
                        left: `${clamp((hoverIdx / (CHART_POINTS - 1)) * 100, 14, 86)}%`,
                      }}
                    >
                      {formatMonthsLabel(
                        Math.round((months * hoverIdx) / (CHART_POINTS - 1))
                      )}
                      <b>{formatUSD(series.withSlotwise[hoverIdx])}</b>
                      No deposit {formatUSD(series.withoutDeposits[hoverIdx])}
                    </div>
                  </>
                ) : null}
              </div>

              <div className="lml-xaxis" aria-hidden="true">
                <span>Today</span>
                <span>{formatMonthsLabel(Math.round(months / 2))}</span>
                <span>{formatMonthsLabel(months)}</span>
              </div>
            </div>
          </div>

          <p className="lml-disc">
            Illustrative estimate assuming ${AVG_SERVICE_PRICE} average service, $
            {AVG_DEPOSIT} deposit hold, and 14% unheld no-shows vs{" "}
            {remindersOn ? "3%" : "5%"} with deposits. By default Slotwise runs in Demo
            Payment Mode until Stripe test keys are configured.
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- FAQ & Live Demo Shop Menu */}
      <section id="faq" className="lml-sec" data-sec="faq" aria-labelledby="lml-faq-h">
        <div className="lml-wrap lml-faq">
          <div className="lml-faqhead" data-rv>
            <p className="lml-kicker">Architecture &amp; honest limits</p>
            <h2 id="lml-faq-h" className="lml-h2">
              Questions, answered
            </h2>
            <p className="lml-lede">
              Plain details on concurrency locks, demo payment mode, timezones, and
              what is seeded in the SQLite database.
            </p>

            <div className="lml-demoshop-card">
              <div className="lml-demoshop-head">
                <span>{shop.name}</span>
                <Link
                  href={`/b/${shop.slug}`}
                  style={{ color: "var(--lml-accent)", fontSize: "12px" }}
                >
                  Book demo &rarr;
                </Link>
              </div>
              <p className="lml-demoshop-meta">
                Fictional demo shop · {shop.timezone} · {shop.staff.length} active staff
              </p>
              <ul className="lml-demoshop-list">
                {shop.services.map((svc) => (
                  <li key={svc.id}>
                    <span>
                      {svc.name} ({formatDuration(svc.durationMinutes)})
                    </span>
                    <span className="lml-demoshop-price">
                      {formatMoney(svc.priceCents)} · {formatMoney(svc.depositCents)} dep
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div data-rv>
            {FAQS.map((f, i) => {
              const open = faqOpen === i;
              return (
                <div key={f.q} className="lml-qa">
                  <h3>
                    <button
                      type="button"
                      className="lml-q"
                      aria-expanded={open}
                      aria-controls={`${chartId}-qa${i}`}
                      onClick={() => setFaqOpen(open ? null : i)}
                    >
                      {f.q}
                      <span className="lml-plus" aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    id={`${chartId}-qa${i}`}
                    className="lml-a"
                    data-open={open ? "true" : "false"}
                    role="region"
                    aria-hidden={!open}
                  >
                    <div>
                      <p>{f.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Bottom Meadow CTA */}
      <section id="join" className="lml-sec lml-join" data-sec="join" aria-labelledby="lml-join-h">
        <div className="lml-wrap">
          <div className="lml-joinbox" data-rv>
            <MeadowCanvas
              className="lml-layer"
              layer={CTA_LAYERS[0]}
              seed={71}
              colors={meadowColors}
            />
            <MeadowCanvas
              className="lml-layer"
              layer={CTA_LAYERS[1]}
              seed={83}
              colors={meadowColors}
            />
            <div className="lml-coins" style={{ transform: "none" }}>
              <HeroCoin
                variant="a"
                metal={metal}
                tint={tint}
                popLabel="24h refund rule"
                reduced={reduced}
              />
              <HeroCoin
                variant="b"
                metal={metal}
                tint={tint}
                popLabel="SQLite locked"
                reduced={reduced}
              />
            </div>
            <MeadowCanvas
              className="lml-layer"
              layer={CTA_LAYERS[2]}
              seed={97}
              colors={meadowColors}
            />

            <div className="lml-joincopy">
              <h2 id="lml-join-h" className="lml-h2">
                Open your shop calendar
              </h2>
              <p>
                Enter your email to create a shop account with your own public booking
                URL, or jump straight into the seeded demo shop.
              </p>

              <form
                className="lml-form"
                data-state={formState}
                noValidate
                onSubmit={handleQuickSignup}
                onAnimationEnd={() => formState === "error" && setFormState("idle")}
              >
                <label htmlFor={`${chartId}-email`} className="lml-sr">
                  Owner email address
                </label>
                <input
                  ref={emailRef}
                  id={`${chartId}-email`}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@yourshop.com"
                  value={email}
                  aria-invalid={formNote ? true : undefined}
                  aria-describedby={`${chartId}-note`}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formNote) setFormNote("");
                  }}
                />
                <button type="submit" className="lml-btn lml-btn--lg">
                  Create shop
                </button>
              </form>

              <p
                id={`${chartId}-note`}
                className="lml-formnote"
                data-state={formNote ? "error" : "idle"}
                aria-live="polite"
              >
                {formNote}
              </p>

              <Link href={`/b/${shop.slug}`} className="lml-join-sublink">
                Or open {shop.name} live booking page &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Footer */}
      <footer className="lml-foot">
        <div className="lml-wrap">
          <div className="lml-footgrid">
            <div>
              <span className="lml-brand">
                <Logo size={24} />
                <span>Slotwise</span>
              </span>
              <p className="lml-tagline">
                Online appointment booking, deposit holds, and staff calendars for
                local shops. Backed by Prisma, Luxon, and SQLite.
              </p>
            </div>

            <div className="lml-col">
              <h4>Platform</h4>
              <ul>
                <li>
                  <a href="#product" onClick={(e) => scrollToSection("#product", e)}>
                    Overview
                  </a>
                </li>
                <li>
                  <a href="#features" onClick={(e) => scrollToSection("#features", e)}>
                    Core features
                  </a>
                </li>
                <li>
                  <a href="#calculator" onClick={(e) => scrollToSection("#calculator", e)}>
                    Deposit estimator
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => scrollToSection("#faq", e)}>
                    FAQ &amp; limits
                  </a>
                </li>
              </ul>
            </div>

            <div className="lml-col">
              <h4>Live Demo</h4>
              <ul>
                <li>
                  <Link href={`/b/${shop.slug}`}>Public booking page</Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleDemoOwnerLogin}
                    style={{ fontSize: "13.5px", opacity: 0.85 }}
                  >
                    Demo owner dashboard
                  </button>
                </li>
                <li>
                  <Link href="/dashboard/calendar">Staff calendar</Link>
                </li>
                <li>
                  <Link href="/dashboard/bookings">Bookings ledger</Link>
                </li>
              </ul>
            </div>

            <div className="lml-col">
              <h4>Account</h4>
              <ul>
                <li>
                  <Link href="/login">Owner sign in</Link>
                </li>
                <li>
                  <Link href="/signup">Create shop account</Link>
                </li>
                <li>
                  <Link href="/dashboard/services">Manage services</Link>
                </li>
                <li>
                  <Link href="/dashboard/settings">Shop policies</Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="lml-word" aria-hidden="true">
            Slotwise
          </div>

          <div className="lml-bar">
            <span>© 2026 Slotwise · Fictional demo shop stored in SQLite</span>
            <nav aria-label="Quick links">
              <Link href={`/b/${shop.slug}`}>Demo booking</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/signup">Create account</Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
