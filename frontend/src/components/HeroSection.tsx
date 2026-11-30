import { ArrowRight, Globe, Mic } from "lucide-react";
import { motion } from "framer-motion";
import bolkhataLogo from "@/assets/bolkhata-logo.png";
import DoodleCrewFooter, { CrewMember, FooterColumn } from "@/components/ui/doodle-crew-footer";
import { Component as LunarGravityCard } from "@/components/ui/lunar-gravity-card";
import { SHOP_CONFIG } from "@/data/demoData";

interface HeroSectionProps {
  onEnterDashboard: () => void;
}

const WORKFLOW_STEPS = [
  { step: "01", title: "Speak", desc: "Hindi, Kannada, Tamil, English" },
  { step: "02", title: "Understand", desc: "AI extracts customer & amount" },
  { step: "03", title: "Confirm", desc: "Approve before saving" },
  { step: "04", title: "Khata Saved", desc: "Instant balance & reminder" },
];

const BOLKHATA_CREW: CrewMember[] = [
  { kind: "yeti", letter: 0, seat: "front", offset: -0.32, name: "Ramesh", says: "2 kilo aata likh do!" },
  { kind: "bird", letter: 1, seat: "top", offset: 0.02, name: "Pip", says: "Hindi · Kannada · Tamil" },
  { kind: "mushroom", letter: 2, seat: "front", offset: 0.12, scale: 0.95, name: "Suresh", says: "₹200 jama ho gaye!" },
  { kind: "kid", letter: 4, seat: "top", offset: -0.05, name: "Priya", says: "Save karun? Haan!" },
  { kind: "ghost", letter: 6, seat: "behind", offset: 0, name: "Khata", says: "Zero missed udhaar!" },
  { kind: "cat", letter: 7, seat: "front", offset: 0.42, flip: true, name: "Gagan", says: "WhatsApp reminder ready!" },
];

const BOLKHATA_COLUMNS: FooterColumn[] = [
  {
    title: "Ledger",
    links: [
      { label: "Voice Khata", href: "#hero-top" },
      { label: "Customers", href: "#hero-top" },
      { label: "Dues & Insights", href: "#hero-top" },
      { label: "WhatsApp Reminders", href: "#hero-top" },
    ],
  },
  {
    title: "Languages",
    links: [
      { label: "Hindi (हिन्दी)" },
      { label: "Kannada (ಕನ್ನಡ)" },
      { label: "Tamil (தமிழ்)" },
      { label: "English & Hinglish" },
    ],
  },
  {
    title: "Architecture",
    links: [
      { label: "React + Vite" },
      { label: "Web Speech STT" },
      { label: "Express + SQLite" },
      { label: "Three.js 3D" },
    ],
  },
  {
    title: "Team",
    links: [
      { label: "Afnan · Frontend" },
      { label: "Shrenik · Backend" },
      { label: "Gagan · Integration" },
      { label: "GitHub Repo", href: "https://github.com/Afnan-0206/BolKhata" },
    ],
  },
];

/**
 * Curved Voice-to-Ledger Ribbon: raw spoken Hindi/Hinglish flows along a sweeping curve
 * from the Moon into the central animated waveform pill, emerging as structured BolKhata
 * ledger entries on the solid ribbon leading into the footer.
 */
function MoonToFooterVoiceWave() {
  const rawSpokenText =
    "Ramesh ke khate mein 2 kilo aata aur ek namak likh do  ·  Suresh ne 200 rupaye jama kar diye  ·  Priya ke kitne paise baaki hain?  ·  Ramesh ke khate mein 2 kilo aata aur ek namak likh do  ·  ";

  const structuredLedgerText =
    "Ramesh · 2 kg Aata + 1 Namak · Total ₹105 · Saved!  ·  Suresh −₹200 Jama · Balance ₹650  ·  Priya ₹620 Baaki  ·  Ramesh · 2 kg Aata + 1 Namak · Total ₹105 · Saved!  ·  ";

  return (
    <div
      className="relative w-full h-[220px] sm:h-[260px] bg-gradient-to-b from-[#050606] via-[#070a09] to-[#09090b] overflow-hidden flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          {/* Full sweeping curve from upper-left/moon down to center pill and up/down into footer */}
          <path
            id="bolkhata-curve-left"
            d="M -40 32 Q 340 205, 720 150"
          />
          <path
            id="bolkhata-curve-right"
            d="M 720 150 Q 1100 95, 1480 228"
          />
          <linearGradient id="bolkhata-ribbon-fill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="55%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>

        {/* Left side: faint raw speech flowing along the curve */}
        <path
          d="M -40 32 Q 340 205, 720 150"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="36"
          strokeLinecap="round"
        />
        <text
          fill="rgba(244, 244, 245, 0.36)"
          fontSize="14.5"
          fontFamily="'DM Sans', sans-serif"
          fontWeight="500"
          letterSpacing="0.01em"
          dy="5"
        >
          <textPath href="#bolkhata-curve-left" startOffset="0%">
            {rawSpokenText}
            <animate
              attributeName="startOffset"
              from="-40%"
              to="0%"
              dur="18s"
              repeatCount="indefinite"
            />
          </textPath>
        </text>

        {/* Right side: solid emerald-obsidian ribbon with crisp structured ledger text */}
        <path
          d="M 720 150 Q 1100 95, 1480 228"
          fill="none"
          stroke="url(#bolkhata-ribbon-fill)"
          strokeWidth="40"
          strokeLinecap="round"
        />
        <text
          fill="#ffffff"
          fontSize="14.5"
          fontFamily="'JetBrains Mono', monospace"
          fontWeight="600"
          letterSpacing="0.01em"
          dy="5"
        >
          <textPath href="#bolkhata-curve-right" startOffset="0%">
            {structuredLedgerText}
            <animate
              attributeName="startOffset"
              from="-45%"
              to="0%"
              dur="18s"
              repeatCount="indefinite"
            />
          </textPath>
        </text>
      </svg>

      {/* Center Voice Waveform Pill */}
      <div
        className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center gap-1 px-5 py-3 rounded-full bg-[#09090b] border-2 border-[#10b981]/60 shadow-[0_0_32px_rgba(16,185,129,0.28)]"
        style={{ top: "calc(58% - 26px)" }}
      >
        {[12, 22, 16, 28, 14, 26, 18, 30, 15, 24, 12, 20, 14].map((h, i) => (
          <motion.span
            key={i}
            className="w-[3px] rounded-full bg-emerald-400"
            animate={{
              height: [`${Math.max(8, h * 0.45)}px`, `${h}px`, `${Math.max(8, h * 0.5)}px`],
            }}
            transition={{
              duration: 0.9 + (i % 4) * 0.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.06,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function HeroSection({ onEnterDashboard }: HeroSectionProps) {
  return (
    <div id="hero-top" className="relative w-full bg-black text-[#f2f4f1] overflow-x-hidden">
      <LunarGravityCard
        header={
          <div className="flex items-center justify-between px-5 sm:px-12 md:px-16 py-4 sm:py-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={bolkhataLogo}
                alt="BolKhata logo"
                width={34}
                height={34}
                className="w-[34px] h-[34px] rounded-lg object-contain shrink-0"
              />
              <div className="min-w-0 truncate">
                <span className="font-bold tracking-tight text-base text-white">
                  BolKhata
                </span>
                <span className="hidden sm:inline text-xs text-zinc-400 ml-2.5">
                  {SHOP_CONFIG.shopName}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-xs text-zinc-300 backdrop-blur-sm">
                <Mic size={13} className="text-[#10b981]" aria-hidden="true" />
                <span>Voice-First Udhaar Ledger</span>
              </span>
              <div
                className="w-9 h-9 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full flex items-center justify-center text-white/60 hover:text-white backdrop-blur-md transition-all"
                title="Click the 3D moon to toggle orbital particles"
              >
                <Globe size={16} strokeWidth={1.6} aria-hidden="true" />
              </div>
            </div>
          </div>
        }
        title={
          <span className="font-display block tracking-[-0.045em] leading-[0.88]">
            <span className="text-zinc-50 font-extrabold drop-shadow-sm">Bol</span>
            <br />
            <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-200 to-zinc-600 drop-shadow-md">
              Khata.
            </span>
          </span>
        }
        description={
          <span className="font-sans text-[0.9375rem] sm:text-[1.125rem] text-zinc-300/90 font-normal leading-relaxed tracking-[-0.01em]">
            Speak your transactions. Never lose track of udhaar. A voice-first digital khata built for Indian kirana shopkeepers.
          </span>
        }
        footer={
          <div className="flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEnterDashboard}
                className="btn btn-primary px-6 sm:px-7 text-sm sm:text-base font-sans font-semibold tracking-[-0.01em]"
              >
                <span>Open Khata Ledger</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t border-white/10 max-w-xl">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="flex flex-col gap-0.5">
                  <span className="text-[10px] sm:text-[11px] font-mono tracking-wider uppercase text-[#34d38a] font-semibold">
                    {item.step} &middot; {item.title}
                  </span>
                  <span className="text-[11px] sm:text-xs font-sans text-zinc-400 leading-snug">
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
      />

      {/* Voice Waves flowing from the Moon into the Doodle Crew Footer */}
      <MoonToFooterVoiceWave />

      {/* Scroll-down Interactive Doodle Crew Footer */}
      <DoodleCrewFooter
        wordmark="BOLKHATA"
        brand="BolKhata"
        blurb="Voice-first digital udhaar ledger for Indian kirana shopkeepers. Speak naturally in Hindi, Kannada, Tamil, or English—confirm and save in seconds."
        tagline="Speak your transactions. Never lose track of udhaar."
        columns={BOLKHATA_COLUMNS}
        crew={BOLKHATA_CREW}
        doodles={["sparkle", "star", "bolt", "heart", "flame", "star", "sparkle", "bolt"]}
        actions={[
          {
            label: "GitHub Repository",
            href: "https://github.com/Afnan-0206/BolKhata",
            icon: "sparkle",
            variant: "outline",
          },
          {
            label: "Open Khata Ledger",
            icon: "bolt",
            variant: "solid",
            onClick: onEnterDashboard,
          },
        ]}
        copyright="© 2026 BolKhata · Sharma General Store Demo. Built by Afnan, Shrenik & Gagan."
        legal={[
          { label: "Voice-First", href: "#hero-top" },
          { label: "Offline Ready", href: "#hero-top" },
        ]}
        socials={[
          { label: "GitHub", href: "https://github.com/Afnan-0206/BolKhata" },
        ]}
        preset="night"
        palette={{
          background: "#09090b",
          ink: "#f4f4f5",
          accent: "#10b981",
        }}
        fontFamily='"Bricolage Grotesque", "Arial Black", sans-serif'
        serifFamily='"DM Sans", system-ui, sans-serif'
      />
    </div>
  );
}
