import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { SettingsSection } from '../settingsTypes';
import { categoryMeta, categoryOrder, matchesSearch, type SettingsNavItem } from '../settingsNav';

interface UebersichtSectionProps {
  items: SettingsNavItem[];
  onOpen: (section: SettingsSection) => void;
}

export function UebersichtSection({ items, onOpen }: UebersichtSectionProps) {
  const [query, setQuery] = useState('');
  const filtered = items.filter((i) => matchesSearch(i, query));

  return (
    <div data-ev-id="ev_6f36a03b23" className="max-w-6xl mx-auto flex flex-col gap-8">
      <div data-ev-id="ev_196a0dec9c" className="flex flex-col gap-4">
        <div data-ev-id="ev_5cef2a7edd">
          <h2 data-ev-id="ev_2523b80f47" className="text-2xl font-semibold text-foreground text-balance">Einstellungen</h2>
          <p data-ev-id="ev_b305bdcb5b" className="text-muted-foreground text-pretty">Wählen Sie einen Bereich oder suchen Sie direkt nach einer Einstellung.</p>
        </div>
        <div data-ev-id="ev_6c97886ff9" className="relative max-w-xl">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input data-ev-id="ev_2b9a850434"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="z. B. Kassier, Logo, Erinnerung, Rechte…"
            className="w-full pl-10 pr-3 py-3 rounded-lg border border-border bg-card shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
      </div>

      {categoryOrder.map((category) => {
        const catItems = filtered.filter((i) => i.category === category);
        if (catItems.length === 0) return null;
        return (
          <section data-ev-id="ev_9c33f0aa59" key={category} className="flex flex-col gap-3">
            <h3 data-ev-id="ev_1d20a0e538" className="text-sm font-semibold text-muted-foreground">{categoryMeta[category].label}</h3>
            <div data-ev-id="ev_c3cae70aee" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {catItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button data-ev-id="ev_400f029bcb"
                    key={item.id}
                    onClick={() => onOpen(item.id)}
                    className="group text-left bg-card border border-border rounded-xl p-4 flex items-start gap-3 hover:border-primary/40 hover:shadow-md transition-all">
                    <div data-ev-id="ev_d72ecd79c7" className={`p-2.5 rounded-lg ${categoryMeta[category].accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div data-ev-id="ev_5da3ac9cbc" className="flex-1 min-w-0">
                      <p data-ev-id="ev_900d5b64d9" className="font-medium text-foreground">{item.label}</p>
                      <p data-ev-id="ev_77a25cb97e" className="text-sm text-muted-foreground text-pretty">{item.description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 mt-1 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                  </button>);
              })}
            </div>
          </section>);
      })}

      {filtered.length === 0 &&
      <p data-ev-id="ev_efee5d4e3d" className="text-muted-foreground">Keine Einstellung gefunden für „{query}“.</p>
      }
    </div>);
}
