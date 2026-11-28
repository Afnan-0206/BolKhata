import { BarChart3, BookOpen, Users } from 'lucide-react';
import { NavTab } from '../types';

interface NavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof BookOpen }> = [
  { id: 'khata', label: 'Khata', icon: BookOpen },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'overview', label: 'Dues', icon: BarChart3 },
];

export function BottomNavigation({ activeTab, onSelectTab }: NavigationProps) {
  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`bottom-nav-btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
