import { ArrowRight, Globe, Mic } from "lucide-react";
import bolkhataLogo from "@/assets/bolkhata-logo.png";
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

export function HeroSection({ onEnterDashboard }: HeroSectionProps) {
  return (
    <div className="relative w-full min-h-dvh bg-black text-[#f2f4f1] overflow-x-hidden">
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
    </div>
  );
}
