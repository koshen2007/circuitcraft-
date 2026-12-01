import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  analyzeCircuitConsoleIssues,
  diffSimulationConsoleEvents,
  formatConsoleTime,
  getSimulationConsoleLabels,
  type ConsoleLogEntry,
} from '../engine/simulationConsoleEngine';
import type {
  BoardSpec,
  LanguageCode,
  PlacedComponent,
  SimulationResult,
  Wire,
} from '../types/hardware';

type ConsoleFilter = 'all' | 'error' | 'warning' | 'events';

interface SimulationConsoleProps {
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  simulation: SimulationResult;
  lang: LanguageCode;
  onSelectComponent?: (instanceId: string) => void;
}

const MAX_LOG_ENTRIES = 60;

function renderSeverityIcon(severity: ConsoleLogEntry['severity']) {
  if (severity === 'error') {
    return <AlertOctagon className="w-3.5 h-3.5 text-[#C53045] dark:text-[#F25769] shrink-0 mt-0.5" />;
  }
  if (severity === 'warning') {
    return <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F5B041] shrink-0 mt-0.5" />;
  }
  if (severity === 'success') {
    return <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7D56] dark:text-[#26C485] shrink-0 mt-0.5" />;
  }
  return <Activity className="w-3.5 h-3.5 text-[#1E56C5] dark:text-[#5294FF] shrink-0 mt-0.5" />;
}

interface ConsoleFilterButtonProps {
  id: ConsoleFilter;
  label: string;
  active: boolean;
  onSelect: (id: ConsoleFilter) => void;
}

const ConsoleFilterButton: React.FC<ConsoleFilterButtonProps> = React.memo(
  ({ id, label, active, onSelect }) => {
    const handleClick = useCallback(() => {
      onSelect(id);
    }, [id, onSelect]);

    return (
      <button
        type="button"
        data-testid={`console-filter-${id}`}
        onClick={handleClick}
        className={`px-2 py-0.5 rounded text-[10.5px] font-semibold transition-colors ${
          active
            ? 'bg-[#0F2143] text-[#FAF7F1] dark:bg-[#5294FF] dark:text-[#07080A]'
            : 'text-[#4D5E78] dark:text-[#98A2B3] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]'
        }`}
      >
        {label}
      </button>
    );
  },
);
ConsoleFilterButton.displayName = 'ConsoleFilterButton';

interface ConsoleLogRowProps {
  entry: ConsoleLogEntry;
  fixPrefix: string;
  onSelectComponent?: (instanceId: string) => void;
}

const ConsoleLogRow: React.FC<ConsoleLogRowProps> = React.memo(
  ({ entry, fixPrefix, onSelectComponent }) => {
    const handleSelect = useCallback(() => {
      if (entry.componentId && onSelectComponent) {
        onSelectComponent(entry.componentId);
      }
    }, [entry.componentId, onSelectComponent]);

    const rowTone =
      entry.severity === 'error'
        ? 'bg-[#FFF5F7] dark:bg-[#1B0E12] border-[#F4CBD3] dark:border-[#4A1C26]'
        : entry.severity === 'warning'
          ? 'bg-[#FFFBF2] dark:bg-[#1A150B] border-[#F2DCAD] dark:border-[#463616]'
          : entry.severity === 'success'
            ? 'bg-[#F3FBF7] dark:bg-[#0B1B15] border-[#C5E8D7] dark:border-[#1B3F31]'
            : 'bg-white dark:bg-[#0E1118] border-[#E6DEC9] dark:border-[#1F2533]';

    return (
      <div
        data-testid="simulation-console-entry"
        data-severity={entry.severity}
        data-code={entry.code}
        className={`rounded-lg border px-2.5 py-1.5 flex items-start gap-2 ${rowTone}`}
      >
        {renderSeverityIcon(entry.severity)}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            {entry.componentId && onSelectComponent ? (
              <button
                type="button"
                onClick={handleSelect}
                className="text-left font-semibold text-[11.5px] text-[#0F2143] dark:text-[#F5F2EB] hover:underline"
              >
                {entry.title}
              </button>
            ) : (
              <span className="font-semibold text-[11.5px] text-[#0F2143] dark:text-[#F5F2EB]">
                {entry.title}
              </span>
            )}
            <span className="font-mono text-[10px] text-[#6B7A94] dark:text-[#7E8798] shrink-0 tabular-nums">
              {entry.timestamp}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-[#3B4C68] dark:text-[#B4BDCD]">
            {entry.detail}
          </p>
          {entry.hint && (
            <p className="mt-1 text-[10.5px] leading-snug font-medium text-[#0E6245] dark:text-[#6EE7B7]">
              <span className="font-semibold">{fixPrefix}</span> {entry.hint}
            </p>
          )}
        </div>
      </div>
    );
  },
);
ConsoleLogRow.displayName = 'ConsoleLogRow';

function areConsolePropsEqual(
  prev: Readonly<SimulationConsoleProps>,
  next: Readonly<SimulationConsoleProps>,
): boolean {
  return (
    prev.board.id === next.board.id &&
    prev.components === next.components &&
    prev.wires === next.wires &&
    prev.simulation === next.simulation &&
    prev.lang === next.lang &&
    prev.onSelectComponent === next.onSelectComponent
  );
}

/**
 * Real-time Multilingual Simulation Console mounted beneath the CircuitWorkbenchCanvas.
 * Logs electrical errors, voltage/current warnings, and live component state transitions
 * in clear beginner-friendly language matching the active UI language setting.
 */
const SimulationConsoleInner: React.FC<SimulationConsoleProps> = ({
  board,
  components,
  wires,
  simulation,
  lang,
  onSelectComponent,
}) => {
  const labels = useMemo(() => getSimulationConsoleLabels(lang), [lang]);
  const [entries, setEntries] = useState<ConsoleLogEntry[]>([]);
  const [activeIssues, setActiveIssues] = useState<ConsoleLogEntry[]>([]);
  const [filter, setFilter] = useState<ConsoleFilter>('all');
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const prevSimRef = useRef<SimulationResult | null>(null);
  const prevIssueKeysRef = useRef<Set<string>>(new Set());
  const prevLangRef = useRef<LanguageCode>(lang);
  const prevBoardIdRef = useRef<string>(board.id);
  const seqRef = useRef<number>(1);

  // Reset history cleanly when switching boards so stale logs from previous boards never linger
  useEffect(() => {
    if (prevBoardIdRef.current !== board.id) {
      prevBoardIdRef.current = board.id;
      prevSimRef.current = null;
      prevIssueKeysRef.current = new Set();
      setEntries([]);
      setActiveIssues([]);
    }
  }, [board.id]);

  // Immediately re-localize visible active diagnostics when the user switches language
  useEffect(() => {
    if (prevLangRef.current === lang) return;
    prevLangRef.current = lang;
    const timestamp = formatConsoleTime();
    const localizedIssues = analyzeCircuitConsoleIssues({
      board,
      components,
      wires,
      simulation,
      lang,
      timestamp,
    });
    setActiveIssues(localizedIssues);
    prevIssueKeysRef.current = new Set(localizedIssues.map((i) => i.id));

    if (simulation.isRunning || simulation.shortCircuit) {
      const rebuilt = diffSimulationConsoleEvents({
        prevSim: null,
        nextSim: simulation,
        prevIssueKeys: new Set(),
        board,
        components,
        wires,
        lang,
        timestamp,
        seqStart: seqRef.current,
      });
      seqRef.current += rebuilt.newEntries.length + 1;
      setEntries(rebuilt.newEntries.slice().reverse().slice(0, MAX_LOG_ENTRIES));
    } else {
      setEntries([]);
    }
  }, [lang, board, components, wires, simulation]);

  // Diff real-time simulation changes, electrical errors, voltage warnings & component state events
  useEffect(() => {
    const timestamp = formatConsoleTime();
    const diff = diffSimulationConsoleEvents({
      prevSim: prevSimRef.current,
      nextSim: simulation,
      prevIssueKeys: prevIssueKeysRef.current,
      board,
      components,
      wires,
      lang,
      timestamp,
      seqStart: seqRef.current,
    });

    prevSimRef.current = simulation;
    prevIssueKeysRef.current = diff.nextIssueKeys;
    setActiveIssues(diff.activeIssues);

    if (diff.newEntries.length > 0) {
      seqRef.current += diff.newEntries.length;
      setEntries((prev) => [...diff.newEntries.slice().reverse(), ...prev].slice(0, MAX_LOG_ENTRIES));
      // Auto-expand console if a serious electrical error occurs while collapsed
      if (diff.newEntries.some((e) => e.severity === 'error')) {
        setCollapsed(false);
      }
    }
  }, [board, components, wires, simulation, lang]);

  const errorCount = useMemo(
    () => activeIssues.filter((i) => i.severity === 'error').length,
    [activeIssues],
  );
  const warningCount = useMemo(
    () => activeIssues.filter((i) => i.severity === 'warning').length,
    [activeIssues],
  );

  const visibleEntries = useMemo(() => {
    if (filter === 'all') return entries;
    if (filter === 'error') return entries.filter((e) => e.severity === 'error');
    if (filter === 'warning') return entries.filter((e) => e.severity === 'warning');
    return entries.filter((e) => e.severity === 'info' || e.severity === 'success');
  }, [entries, filter]);

  const filterTabs = useMemo<Array<{ id: ConsoleFilter; label: string }>>(
    () => [
      { id: 'all', label: labels.filterAll },
      { id: 'error', label: labels.filterErrors },
      { id: 'warning', label: labels.filterWarnings },
      { id: 'events', label: labels.filterEvents },
    ],
    [labels.filterAll, labels.filterErrors, labels.filterWarnings, labels.filterEvents],
  );

  const handleSelectFilter = useCallback((nextFilter: ConsoleFilter) => {
    setFilter(nextFilter);
  }, []);

  const handleClearLogs = useCallback(() => {
    setEntries([]);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((v) => !v);
  }, []);

  return (
    <section
      data-testid="simulation-console"
      aria-label={labels.title}
      className="shrink-0 border-t border-[#DFD6C3] dark:border-[#232833] bg-[#F5F0E6] dark:bg-[#090B10] text-xs flex flex-col"
    >
      {/* Console Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[#E5DEC9] dark:border-[#1D222D] bg-[#EFE9DC] dark:bg-[#0D1017]">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[#0F2143] dark:text-[#7EB0FF] shrink-0" />
          <span className="font-semibold text-[#0F2143] dark:text-[#F5F2EB] tracking-tight whitespace-nowrap">
            {labels.title}
          </span>

          {/* Static Diagnostic Health Indicators */}
          {simulation.isRunning || simulation.shortCircuit ? (
            <div className="flex items-center gap-1.5">
              {errorCount > 0 && (
                <span
                  data-testid="console-error-badge"
                  className="px-1.5 py-0.5 rounded bg-[#FCECEF] dark:bg-[#2F1218] text-[#C53045] dark:text-[#F25769] border border-[#F3C2CC] dark:border-[#632230] font-mono text-[10px] font-semibold tabular-nums"
                >
                  {errorCount} {labels.errorsUnit}
                </span>
              )}
              {warningCount > 0 && (
                <span
                  data-testid="console-warning-badge"
                  className="px-1.5 py-0.5 rounded bg-[#FEF5E7] dark:bg-[#2A200E] text-[#B45309] dark:text-[#F5B041] border border-[#F5D8A7] dark:border-[#5C441A] font-mono text-[10px] font-semibold tabular-nums"
                >
                  {warningCount} {labels.warningsUnit}
                </span>
              )}
              {errorCount === 0 && warningCount === 0 && (
                <span
                  data-testid="console-healthy-badge"
                  className="px-1.5 py-0.5 rounded bg-[#E6F5EE] dark:bg-[#0F291F] text-[#0E7D56] dark:text-[#26C485] border border-[#B9E2CF] dark:border-[#1D4E3B] font-mono text-[10px] font-semibold"
                >
                  {labels.healthyBadge}
                </span>
              )}
            </div>
          ) : (
            <span className="hidden sm:inline text-[11px] text-[#5B6B84] dark:text-[#8690A2] truncate">
              {labels.subtitleStandby}
            </span>
          )}
        </div>

        {/* Filter Buttons & Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!collapsed && (
            <div className="flex items-center rounded-md border border-[#D8CEBC] dark:border-[#242A37] bg-[#FAF7F1] dark:bg-[#0A0C12] p-0.5">
              {filterTabs.map((tab) => (
                <ConsoleFilterButton
                  key={tab.id}
                  id={tab.id}
                  label={tab.label}
                  active={filter === tab.id}
                  onSelect={handleSelectFilter}
                />
              ))}
            </div>
          )}

          {!collapsed && entries.length > 0 && (
            <button
              type="button"
              data-testid="console-clear-btn"
              onClick={handleClearLogs}
              aria-label={labels.clearBtn}
              title={labels.clearBtn}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#D8CEBC] dark:border-[#242A37] bg-[#FAF7F1] dark:bg-[#12151E] text-[10.5px] font-medium text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">{labels.clearBtn}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="console-toggle-btn"
            aria-expanded={!collapsed}
            onClick={handleToggleCollapse}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#D8CEBC] dark:border-[#242A37] bg-[#FAF7F1] dark:bg-[#12151E] text-[10.5px] font-medium text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-[#F5F2EB]"
          >
            {collapsed ? (
              <>
                <ChevronUp className="w-3 h-3" />
                <span>{labels.expandBtn}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                <span>{labels.collapseBtn}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Real-Time Log Stream */}
      {!collapsed && (
        <div
          data-testid="simulation-console-feed"
          className="h-[116px] overflow-y-auto px-3 py-2 space-y-1.5 bg-[#FAF7F1] dark:bg-[#07090D]"
        >
          {visibleEntries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center px-4 text-[11.5px] text-[#5B6B84] dark:text-[#8690A2]">
              {entries.length === 0 ? labels.emptyStandby : labels.emptyFiltered}
            </div>
          ) : (
            visibleEntries.map((entry) => (
              <ConsoleLogRow
                key={entry.id}
                entry={entry}
                fixPrefix={labels.fixPrefix}
                onSelectComponent={onSelectComponent}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
};

export const SimulationConsole = React.memo(
  SimulationConsoleInner,
  areConsolePropsEqual,
);
SimulationConsole.displayName = 'SimulationConsole';
