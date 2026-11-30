import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Search, X } from 'lucide-react';
import { APP_SHORTCUTS, SHORTCUT_CATEGORIES, ShortcutItem } from '../utils/shortcuts';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  const filteredByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map<ShortcutItem['category'], ShortcutItem[]>();

    for (const cat of SHORTCUT_CATEGORIES) {
      if (selectedCategory !== 'all' && selectedCategory !== cat) continue;
      const items = APP_SHORTCUTS.filter(item => {
        if (item.category !== cat) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.keys.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      });
      if (items.length > 0) {
        groups.set(cat, items);
      }
    }

    return Array.from(groups.entries());
  }, [search, selectedCategory]);

  if (!isOpen) return null;

  const renderKeyCaps = (keys: string) => {
    const alternatives = keys.split(' / ');
    return (
      <div className="flex items-center gap-1 flex-wrap justify-end shrink-0">
        {alternatives.map((alt, altIdx) => {
          const tokens = alt.split('+').reduce<string[]>((acc, part, idx, arr) => {
            if (part === '' && idx > 0 && idx === arr.length - 1) {
              acc.push('+');
            } else if (part !== '') {
              acc.push(part);
            }
            return acc;
          }, []);
          return (
            <React.Fragment key={altIdx}>
              {altIdx > 0 && <span className="text-[10px] text-slate-400 px-0.5">o</span>}
              <span className="inline-flex items-center gap-0.5">
                {tokens.map((tok, tIdx) => (
                  <React.Fragment key={tIdx}>
                    {tIdx > 0 && <span className="text-[10px] text-slate-400">+</span>}
                    <kbd className="px-1.5 py-0.5 min-w-[22px] text-center font-mono text-[10.5px] font-bold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-amber-300 border border-slate-300 dark:border-slate-700 shadow-[0_1px_0_rgba(0,0,0,0.08)]">
                      {tok}
                    </kbd>
                  </React.Fragment>
                ))}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 select-none print:hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ayuda de atajos de teclado"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl h-[84vh] max-h-[780px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Atajos de Teclado
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Referencia rápida de teclas para agilizar el diseño, la navegación, la simulación y la impresión.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ayuda de atajos"
            data-tooltip="Cerrar"
            data-shortcut="Esc"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              autoFocus
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar atajo por acción o tecla (ej. imprimir, Ctrl+S, tabla, F5)..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              Todos ({APP_SHORTCUTS.length})
            </button>
            {SHORTCUT_CATEGORIES.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Shortcuts Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
          {filteredByCategory.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No se encontraron atajos que coincidan con «{search}».
            </div>
          ) : (
            filteredByCategory.map(([category, items]) => (
              <section key={category} className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 px-1">
                  {category}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {items.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {item.description}
                        </div>
                      </div>
                      {renderKeyCaps(item.keys)}
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>
            Consejo: al pasar el ratón por cualquier botón o icono verás su tecla rápida al instante.
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <kbd className="px-1.5 py-0.5 font-mono text-[10px] font-bold rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              F1
            </kbd>
            <span>/</span>
            <kbd className="px-1.5 py-0.5 font-mono text-[10px] font-bold rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              ?
            </kbd>
            <span>abrir ·</span>
            <kbd className="px-1.5 py-0.5 font-mono text-[10px] font-bold rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              Esc
            </kbd>
            <span>cerrar</span>
          </div>
        </div>
      </div>
    </div>
  );
};
