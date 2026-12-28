import { useState } from 'react';
import { LayoutGrid, Search, Settings } from 'lucide-react';
import type { SettingsSection } from './settingsTypes';
import { categoryMeta, categoryOrder, matchesSearch, getVisibleSettingsItems } from './settingsNav';

interface SettingsSidebarProps {
  activeSection: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  canAccessSettings: boolean;
  canAdminRentalItems: boolean;
  isAdmin: boolean;
  isKommandant: boolean;
}

export function SettingsSidebar({
  activeSection,
  onSectionChange,
  canAccessSettings,
  canAdminRentalItems
}: SettingsSidebarProps) {
  const [query, setQuery] = useState('');
  const visibleItems = getVisibleSettingsItems(canAccessSettings, canAdminRentalItems).filter((i) => matchesSearch(i, query));

  return (
    <aside data-ev-id="ev_747207808f" className="w-64 bg-card border-r border-border hidden md:flex flex-col">
      <div data-ev-id="ev_b6226c783d" className="p-4 border-b border-border flex flex-col gap-3">
        <div data-ev-id="ev_62594a9541" className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          <h1 data-ev-id="ev_3152a52cf9" className="font-semibold text-lg">Einstellungen</h1>
        </div>
        <div data-ev-id="ev_7a2fe4492a" className="relative">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_2a507c095d"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Einstellung suchen…"
            className="w-full pl-8 pr-2 py-1.5 text-sm rounded-md border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
      </div>

      <nav data-ev-id="ev_6098f0b005" className="flex-1 overflow-y-auto py-3">
        {canAccessSettings && !query &&
        <button data-ev-id="ev_c1394282fb"
          onClick={() => onSectionChange('uebersicht')}
          className={`w-full flex items-center gap-3 px-4 py-2 mb-3 text-sm transition-colors ${
          activeSection === 'uebersicht' ?
          'bg-primary/10 text-primary font-medium border-r-2 border-primary' :
          'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
            <LayoutGrid className="w-4 h-4" />
            Übersicht
          </button>
        }
        {categoryOrder.map((category) => {
          const items = visibleItems.filter((item) => item.category === category);
          if (items.length === 0) return null;
          return (
            <div data-ev-id="ev_b14a06db09" key={category} className="mb-5">
              <h2 data-ev-id="ev_b7f0eeb442" className="px-4 mb-1.5 text-xs font-semibold text-muted-foreground">
                {categoryMeta[category].label}
              </h2>
              <ul data-ev-id="ev_bfe334c0e0" className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <li data-ev-id="ev_85f6ae8642" key={item.id}>
                      <button data-ev-id="ev_9be9c39b06"
                        onClick={() => {onSectionChange(item.id);setQuery('');}}
                        className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                        isActive ?
                        'bg-primary/10 text-primary font-medium border-r-2 border-primary' :
                        'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span data-ev-id="ev_c32ce58234" className="truncate">{item.label}</span>
                      </button>
                    </li>);
                })}
              </ul>
            </div>);
        })}
        {visibleItems.length === 0 &&
        <p data-ev-id="ev_d7dc619a9d" className="px-4 text-sm text-muted-foreground">Keine Treffer.</p>
        }
      </nav>
    </aside>);
}
