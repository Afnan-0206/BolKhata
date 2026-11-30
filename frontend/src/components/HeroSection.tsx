import { ArrowRight, CheckCircle2, Mic, ShieldCheck } from "lucide-react";
import bolkhataLogo from "@/assets/bolkhata-logo.png";
import { SHOP_CONFIG } from "@/data/demoData";

interface HeroSectionProps {
  onEnterDashboard: () => void;
}

const WORKFLOW_STEPS = [
  { step: "01", title: "Bolein", desc: "Hindi, Kannada, Tamil, English" },
  { step: "02", title: "Samjhe", desc: "AI extracts customer & items" },
  { step: "03", title: "Confirm", desc: "Approve before saving" },
  { step: "04", title: "Khata Saved", desc: "Instant balance & reminder" },
];

export function HeroSection({ onEnterDashboard }: HeroSectionProps) {
  return (
    <div className="relative w-full min-h-dvh bg-[#050507] text-[#f4f4f5] flex flex-col justify-between overflow-x-hidden">
      {/* Grounded Emerald & Warm Saffron Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full opacity-35"
          style={{
            background:
              "radial-gradient(circle, rgba(16, 185, 129, 0.24) 0%, transparent 70%)",
            filter: "blur(80px)",
          }}
        />
        <div
          className="absolute -bottom-48 left-1/2 -translate-x-1/2 w-[150vw] max-w-[1800px] h-[420px] rounded-[100%]"
          style={{
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(16, 185, 129, 0.36) 0%, rgba(245, 158, 11, 0.16) 30%, transparent 72%)",
            filter: "blur(48px)",
          }}
        />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto flex items-center justify-between px-5 sm:px-10 py-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={bolkhataLogo}
            alt="BolKhata logo"
            width={34}
            height={34}
            className="w-[34px] h-[34px] rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0 truncate">
            <span className="font-display font-bold tracking-tight text-base text-white">
              BolKhata
            </span>
            <span className="hidden sm:inline text-xs text-zinc-400 ml-2.5">
              {SHOP_CONFIG.shopName}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
          <Mic size={13} aria-hidden="true" />
          <span>Voice-First Udhaar Ledger</span>
        </span>
      </header>

      {/* Main Split Hero Content */}
      <main className="relative z-20 flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-10 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Headline, Value Prop & CTA */}
        <div className="lg:col-span-6 flex flex-col items-start">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] border border-white/10 text-[11px] font-mono uppercase tracking-wider text-zinc-300 mb-5">
            <ShieldCheck size={13} className="text-emerald-400" aria-hidden="true" />
            <span>Built for Indian Kirana Stores</span>
          </span>

          <h1 className="font-display text-[clamp(2.85rem,7vw,5.25rem)] font-extrabold tracking-[-0.045em] leading-[0.9] mb-5">
            <span className="text-zinc-50">Bol</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-200">
              Khata.
            </span>
          </h1>

          <p className="font-sans text-base sm:text-lg text-zinc-300 leading-relaxed max-w-[460px] mb-7">
            Speak your transactions. Never lose track of udhaar. Record credit,
            payments, and WhatsApp reminders in seconds without typing.
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            <button
              type="button"
              onClick={onEnterDashboard}
              className="btn btn-primary px-7 text-base font-sans font-semibold"
            >
              <span>Open Khata Ledger</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/10">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="flex flex-col gap-0.5">
                <span className="text-[11px] font-mono tracking-wider uppercase text-emerald-400 font-semibold">
                  {item.step} &middot; {item.title}
                </span>
                <span className="text-xs text-zinc-400 leading-snug">
                  {item.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Grounded Interactive Voice-to-Ledger Live Preview Card */}
        <div className="lg:col-span-6 flex justify-center lg:justify-end">
          <div className="w-full max-w-[480px] rounded-2xl bg-[#0c0d10]/85 backdrop-blur-md border border-white/10 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-300">
                  Live Voice Example
                </span>
              </div>
              <span className="text-[11px] text-zinc-500 font-mono">
                Hindi · Hinglish
              </span>
            </div>

            {/* Spoken Input Bubble */}
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3.5 mb-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 mb-1">
                Shopkeeper Speaks
              </div>
              <p className="text-sm sm:text-base text-zinc-100 font-medium">
                &ldquo;Ramesh ke khate mein 2 kilo aata aur ek namak likh do.&rdquo;
              </p>
            </div>

            {/* Extracted Ledger Table */}
            <div className="rounded-xl bg-[#07080a] border border-white/[0.07] p-4 mb-4">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <div className="text-base font-bold text-white">Ramesh Kumar</div>
                  <div className="text-xs text-zinc-400">Sector 4 · Udhaar Entry</div>
                </div>
                <span className="text-lg font-bold text-emerald-400 tabular-nums">
                  ₹105
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-zinc-300 border-t border-white/[0.06] pt-2.5">
                <div className="flex justify-between">
                  <span>Aata (2 kg)</span>
                  <span className="tabular-nums text-zinc-400">₹80</span>
                </div>
                <div className="flex justify-between">
                  <span>Namak (1 packet)</span>
                  <span className="tabular-nums text-zinc-400">₹25</span>
                </div>
              </div>
            </div>

            {/* Spoken Confirmation */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <p className="text-xs sm:text-sm text-emerald-100 truncate">
                  &ldquo;Ramesh, ₹105. Save karun?&rdquo; &rarr; <strong>Haan</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={onEnterDashboard}
                className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 shrink-0"
              >
                Try now &rarr;
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
