import { Plus, Volume2, VolumeX } from 'lucide-react';
import bolkhataLogo from '../assets/bolkhata-logo.png';
import { SHOP_CONFIG } from '../data/demoData';
import { NavTab } from '../types';
import { SlidingTabs } from './SlidingTabs';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  customersOwingCount: number;
  speechEnabled: boolean;
  onToggleSpeech: () => void;
  onOpenQuickEntry: () => void;
  onBackToHero: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  customersOwingCount,
  speechEnabled,
  onToggleSpeech,
  onOpenQuickEntry,
  onBackToHero,
}: HeaderProps) {
  const navItems: Array<{ id: NavTab; label: string; badge?: number }> = [
    { id: 'khata', label: 'Khata' },
    { id: 'customers', label: 'Customers', badge: customersOwingCount },
    { id: 'overview', label: 'Dues & Insights' },
  ];

  return (
    <header className="app-header bg-[#0c0d10]/90 backdrop-blur-md">
      <button
        type="button"
        onClick={onBackToHero}
        className="header-brand text-left hover:opacity-90 transition-opacity"
        title="Return to BolKhata Hero"
      >
        <img
          src={bolkhataLogo}
          alt="BolKhata logo"
          width={34}
          height={34}
          className="w-[34px] h-[34px] rounded-lg object-contain shrink-0"
        />
        <div className="brand-text hidden sm:flex">
          <div className="brand-title-row">
            <span className="brand-wordmark">BolKhata</span>
          </div>
          <span className="shop-name hidden lg:block">{SHOP_CONFIG.shopName}</span>
        </div>
      </button>

      {/* Desktop Sliding Navigation Bar */}
      <div className="hidden md:flex items-center">
        <SlidingTabs items={navItems} value={activeTab} onChange={onSelectTab} />
      </div>

      <div className="header-meta">
        <button
          type="button"
          onClick={onToggleSpeech}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
            speechEnabled
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle browser spoken confirmation (SpeechSynthesis)"
          aria-pressed={speechEnabled}
        >
          {speechEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          <span className="hidden sm:inline">{speechEnabled ? 'Voice On' : 'Voice Off'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenQuickEntry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#059669] text-zinc-950 font-semibold text-xs transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
          <span>Quick Entry</span>
        </button>

        <span
          className="status-pill hidden lg:inline-flex"
          title="Running with local frontend demo data; backend not connected"
        >
          <span className="status-dot" aria-hidden="true" />
          <span>{SHOP_CONFIG.isDemoMode ? 'Demo' : 'Live'}</span>
        </span>
      </div>
    </header>
  );
}
