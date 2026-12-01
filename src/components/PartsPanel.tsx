import React, { useMemo, useState } from 'react';
import { LayoutGrid, List, Plus, RotateCw, Search, Trash2 } from 'lucide-react';
import { COMPONENT_CATALOG, getComponentSpec } from '../data/components';
import { getUI, pickLangText } from '../data/translations';
import { searchComponents } from '../engine/boardSearch';
import { normalizeRotation } from '../engine/componentTransform';
import { getPartVisualHint, PartThumbnail } from './PartThumbnail';
import type {
  ComponentCategory,
  ComponentTypeId,
  LanguageCode,
  PlacedComponent,
} from '../types/hardware';

interface PartsPanelProps {
  lang: LanguageCode;
  selectedComponent: PlacedComponent | null;
  onAddComponent: (typeId: ComponentTypeId) => void;
  onRemoveComponent: (instanceId: string) => void;
  onRotateComponent: (instanceId: string, deltaDeg?: number) => void;
  onUpdateControl: (instanceId: string, val: number) => void;
}

export const PartsPanel: React.FC<PartsPanelProps> = React.memo(({
  lang,
  selectedComponent,
  onAddComponent,
  onRemoveComponent,
  onRotateComponent,
  onUpdateControl,
}) => {
  const ui = getUI(lang);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ComponentCategory>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');

  const filtered = useMemo(() => {
    const bySearch = searchComponents(COMPONENT_CATALOG, query);
    if (category === 'all') return bySearch;
    return bySearch.filter((c) => c.category === category);
  }, [query, category]);

  const selectedSpec = selectedComponent ? getComponentSpec(selectedComponent.typeId) : null;

  const categories: Array<{ id: 'all' | ComponentCategory; label: string }> = [
    { id: 'all', label: ui.allCategories },
    { id: 'semiconductor', label: ui.categorySemiconductor },
    { id: 'power', label: ui.categoryPower },
    { id: 'drone', label: ui.categoryDrone },
    { id: 'rc', label: ui.categoryRc },
    { id: 'actuator', label: ui.categoryActuator },
    { id: 'sensor', label: ui.categorySensor },
    { id: 'passive', label: ui.categoryPassive },
    { id: 'display', label: ui.categoryDisplay },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 lg:overflow-y-auto lg:h-full text-[#0F2143] dark:text-[#EAE6DD]">
      {/* Selected Component Inspector */}
      {selectedComponent && selectedSpec && (
        <div className="p-3.5 rounded-xl cc-paper-card border border-[#C6BAA6] dark:border-[#2C3548] space-y-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PartThumbnail typeId={selectedComponent.typeId} size={46} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[#B86022] dark:text-[#E59A4B]">{ui.selectedPartTitle}</p>
              <h3 className="text-sm font-bold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                {selectedComponent.label}
              </h3>
              <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5] truncate">
                {getPartVisualHint(selectedComponent.typeId, lang)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="inspector-rotate-btn"
              onClick={() => onRotateComponent(selectedComponent.instanceId, 90)}
              aria-label={`Rotate ${selectedComponent.label} 90 degrees`}
              title="Rotate 90° (R)"
              className="flex-1 min-w-[104px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0F2143] hover:bg-[#17305F] text-[#FAF7F0] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] dark:text-[#07080A] text-xs font-semibold whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              <span>Rotate</span>
              <span className="font-mono opacity-85">{normalizeRotation(selectedComponent.rotation)}°</span>
            </button>
            <button
              type="button"
              onClick={() => onRemoveComponent(selectedComponent.instanceId)}
              aria-label={`${ui.removePart} ${selectedComponent.label}`}
              className="flex-1 min-w-[104px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E5B8BF] dark:border-[#5C2430] bg-[#FDF2F4] dark:bg-[#231015] text-xs font-semibold text-[#C53045] dark:text-[#F88392] hover:bg-[#FCE4E8] dark:hover:bg-[#31151C]"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{ui.removePart}</span>
            </button>
          </div>

          <p className="text-xs text-[#334460] dark:text-[#C5CDDB] leading-relaxed">
            {pickLangText(selectedSpec.summary, lang)}
          </p>

          <div className="divide-y divide-[#E5DEC9] dark:divide-[#20242F]">
            {selectedSpec.pins.map((p) => (
              <div key={p.id} className="flex items-center justify-between text-xs py-1.5">
                <span className="font-mono font-semibold text-[#1E56C5] dark:text-[#7EB0FF]">{p.label}</span>
                <span className="text-[#4D5E78] dark:text-[#9BA4B5] text-right truncate ml-2">{p.description}</span>
              </div>
            ))}
          </div>

          {selectedSpec.interactiveControl && (
            <div className="pt-2 border-t border-[#E5DEC9] dark:border-[#232833]">
              {selectedSpec.interactiveControl.kind === 'toggle' ? (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateControl(
                      selectedComponent.instanceId,
                      selectedComponent.controlValue > 0 ? 0 : 1,
                    )
                  }
                  className={`w-full py-2 rounded-lg text-xs font-semibold transition-colors ${
                    selectedComponent.controlValue > 0
                      ? 'bg-[#0E7D56] text-white dark:bg-[#26C485] dark:text-[#07080A]'
                      : 'bg-white dark:bg-[#13161E] border border-[#DDD4C4] dark:border-[#282E3D] text-[#0F2143] dark:text-[#EAE6DD]'
                  }`}
                >
                  {selectedSpec.interactiveControl.label}:{' '}
                  {selectedComponent.controlValue > 0 ? 'ON' : 'OFF'}
                </button>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="inspector-slider" className="font-medium text-[#2A3B59] dark:text-[#D7DCE6]">
                      {selectedSpec.interactiveControl.label}
                    </label>
                    <span className="font-mono font-semibold text-[#0F2143] dark:text-[#7EB0FF] tabular-nums">
                      {selectedComponent.controlValue} {selectedSpec.interactiveControl.unit}
                    </span>
                  </div>
                  <input
                    id="inspector-slider"
                    type="range"
                    min={selectedSpec.interactiveControl.min ?? 0}
                    max={selectedSpec.interactiveControl.max ?? 100}
                    value={selectedComponent.controlValue}
                    onChange={(e) =>
                      onUpdateControl(selectedComponent.instanceId, Number(e.target.value))
                    }
                    className="w-full accent-[#0F2143] dark:accent-[#5294FF]"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search, View Mode & Category Filter */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0F2143] dark:text-[#F5F2EB]">{ui.partsCatalogTitle}</h3>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EFE8DB] dark:bg-[#141720] border border-[#DDD4C4] dark:border-[#232833]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Detail List View"
              title="Detail List View"
              className={`p-1 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#232837] text-[#0F2143] dark:text-[#F5F2EB] shadow-2xs'
                  : 'text-[#4D5E78] dark:text-[#8E98AA] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Visual Grid View"
              title="Visual Grid View"
              className={`p-1 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#232837] text-[#0F2143] dark:text-[#F5F2EB] shadow-2xs'
                  : 'text-[#4D5E78] dark:text-[#8E98AA] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7A94] dark:text-[#788296] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.searchPartPlaceholder}
            aria-label={ui.searchPartPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DDD4C4] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#0B0D12] text-xs text-[#0F2143] dark:text-[#F5F2EB] placeholder:text-[#7A879C] dark:placeholder:text-[#667085] focus:outline-none focus:border-[#0F2143] dark:focus:border-[#5294FF]"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF] dark:text-[#07080A] font-semibold'
                  : 'bg-[#FAF7F1] dark:bg-[#12151D] border border-[#E5DEC9] dark:border-[#232833] text-[#3B4B66] dark:text-[#B8C0D0] hover:border-[#0F2143] dark:hover:border-[#3E485E]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Component Visual Catalog */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E8E0D1] dark:border-[#20242F]">
          {filtered.map((part) => (
            <div
              key={part.typeId}
              className="flex flex-col justify-between p-2.5 rounded-xl border border-[#E5DEC9] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#11141B] hover:border-[#0F2143]/45 dark:hover:border-[#5294FF]/50 transition-colors gap-2"
            >
              <div className="flex flex-col items-center text-center gap-1.5">
                <PartThumbnail typeId={part.typeId} size={58} />
                <div className="w-full min-w-0">
                  <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                    {part.shortName}
                  </div>
                  <div className="text-[10.5px] text-[#4D5E78] dark:text-[#9BA4B5] line-clamp-2 leading-snug mt-0.5">
                    {getPartVisualHint(part.typeId, lang)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAddComponent(part.typeId)}
                aria-label={`${ui.addToBench}: ${part.shortName}`}
                className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#282F3D] bg-white dark:bg-[#171B24] text-xs font-semibold text-[#0F2143] dark:text-[#EAE6DD] hover:bg-[#0F2143] hover:border-[#0F2143] hover:text-[#FAF7F0] dark:hover:bg-[#5294FF] dark:hover:border-[#5294FF] dark:hover:text-[#07080A] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#EDE6D8] dark:divide-[#1E232E] border-t border-[#EDE6D8] dark:border-[#1E232E]">
          {filtered.map((part) => (
            <div key={part.typeId} className="py-3 flex items-start gap-3">
              <PartThumbnail typeId={part.typeId} size={52} />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] leading-snug">
                      {part.name}
                    </div>
                    <div className="text-[11px] font-medium text-[#B86022] dark:text-[#E59A4B] leading-snug">
                      {getPartVisualHint(part.typeId, lang)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddComponent(part.typeId)}
                    aria-label={`${ui.addToBench}: ${part.shortName}`}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#282F3D] bg-white dark:bg-[#171B24] text-xs font-semibold text-[#0F2143] dark:text-[#EAE6DD] hover:bg-[#0F2143] hover:text-[#FAF7F0] dark:hover:bg-[#5294FF] dark:hover:text-[#07080A] transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
                <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5] leading-relaxed line-clamp-2">
                  {pickLangText(part.summary, lang)}
                </p>
                <div className="text-[10.5px] font-mono text-[#6B7A94] dark:text-[#788296]">
                  Pins: {part.pins.map((p) => p.label).join(' · ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
PartsPanel.displayName = 'PartsPanel';
