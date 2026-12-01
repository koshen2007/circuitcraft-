import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FolderOpen, Save, ShoppingBag, Trash2, Upload, X } from 'lucide-react';
import { buildBillOfMaterials, formatBomText, parseImportedProjectJson } from '../engine/projectStorage';
import type { BoardSpec, LanguageCode, PlacedComponent, SavedCircuitProject, Wire } from '../types/hardware';

interface SavedProjectsModalProps {
  open: boolean;
  lang: LanguageCode;
  board: BoardSpec;
  components: PlacedComponent[];
  wires: Wire[];
  savedProjects: SavedCircuitProject[];
  onClose: () => void;
  onSaveCurrent: (name: string) => void;
  onLoadProject: (project: SavedCircuitProject) => void;
  onDeleteProject: (projectId: string) => void;
}

export const SavedProjectsModal: React.FC<SavedProjectsModalProps> = ({
  open,
  lang,
  board,
  components,
  wires,
  savedProjects,
  onClose,
  onSaveCurrent,
  onLoadProject,
  onDeleteProject,
}) => {
  const [tab, setTab] = useState<'projects' | 'bom'>('projects');
  const [projectName, setProjectName] = useState('');
  const [savedToast, setSavedToast] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedBom, setCopiedBom] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const bom = useMemo(() => buildBillOfMaterials(board, components, wires), [board, components, wires]);

  if (!open) return null;

  const isHinglish = lang === 'hinglish';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCurrent(projectName.trim() || `${board.shortName} Circuit`);
    setProjectName('');
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleCopyBom = async () => {
    try {
      await navigator.clipboard.writeText(formatBomText(board, components, wires));
      setCopiedBom(true);
      setTimeout(() => setCopiedBom(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportJson = () => {
    const payload = {
      app: 'CircuitCraft',
      exportedAt: new Date().toISOString(),
      boardId: board.id,
      boardName: board.name,
      components,
      wires,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${board.id}-circuit.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedProjectJson(text);
      if (!imported) {
        setImportError(isHinglish ? 'Valid CircuitCraft JSON file chuno.' : 'Invalid CircuitCraft JSON file.');
        return;
      }
      onLoadProject(imported);
      onClose();
    } catch {
      setImportError(isHinglish ? 'File padhne me error aaya.' : 'Failed to read circuit file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2143]/55 dark:bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Circuits and Parts List"
      onClick={onClose}
    >
      <div
        data-testid="saved-projects-modal"
        className="w-full sm:max-w-lg max-h-[84vh] flex flex-col bg-white dark:bg-[#0E1015] text-[#0F2143] dark:text-[#F5F2EB] rounded-t-2xl sm:rounded-2xl border border-[#C6BAA6] dark:border-[#2A303E] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5DEC9] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#12151E]">
          <div className="inline-flex rounded-lg border border-[#DDD4C4] dark:border-[#232833] bg-[#EFE8DB] dark:bg-[#0A0C10] p-0.5">
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                tab === 'projects'
                  ? 'bg-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF] dark:text-[#07080A]'
                  : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Circuits ({savedProjects.length})
            </button>
            <button
              type="button"
              data-testid="bom-tab-btn"
              onClick={() => setTab('bom')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                tab === 'bom'
                  ? 'bg-[#0F2143] text-[#FAF7F0] dark:bg-[#5294FF] dark:text-[#07080A]'
                  : 'text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#0F2143] dark:hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Parts List (BOM)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#4D5E78] dark:text-[#9BA4B5] hover:bg-[#EFE8DB] dark:hover:bg-[#1D2230] hover:text-[#0F2143] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'projects' ? (
            <>
              <form onSubmit={handleSave} className="flex items-center gap-2">
                <input
                  type="text"
                  data-testid="save-project-input"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder={isHinglish ? 'Circuit ka naam likho (e.g. Mera Smart Fan)' : 'Circuit name (e.g. Smart Fan)'}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-[#FAF7F1] dark:bg-[#13161E] text-xs text-[#0F2143] dark:text-[#F5F2EB] placeholder:text-[#7A879C] focus:outline-none focus:border-[#0F2143] dark:focus:border-[#5294FF]"
                />
                <button
                  type="submit"
                  data-testid="save-project-submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] text-[#FAF7F0] dark:text-[#07080A] text-xs font-bold whitespace-nowrap"
                >
                  {savedToast ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                  {savedToast ? 'Saved!' : 'Save'}
                </button>
              </form>

              <div className="flex items-center justify-between text-xs text-[#4D5E78] dark:text-[#9BA4B5]">
                <span>
                  {board.shortName} · {components.length} Parts · {wires.length} Wires
                </span>
                <div className="flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => void handleImportFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[#0E7D56] dark:text-[#26C485] hover:underline font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1 text-[#1E56C5] dark:text-[#7EB0FF] hover:underline font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>
                </div>
              </div>
              {importError && (
                <p className="text-[11px] font-medium text-[#C53045] dark:text-[#F25769]">
                  {importError}
                </p>
              )}

              {savedProjects.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#4D5E78] dark:text-[#9BA4B5] border border-dashed border-[#D6CBB8] dark:border-[#262C38] rounded-xl">
                  {isHinglish
                    ? 'Abhi koi circuit save nahi hai. Upar naam daalkar Save karo!'
                    : 'No saved circuits yet. Enter a name above and click Save.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {savedProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E5DEC9] dark:border-[#232833] bg-[#FAF7F1] dark:bg-[#12151E]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F2143] dark:text-[#F5F2EB] truncate">
                          {proj.name}
                        </p>
                        <p className="text-[11px] text-[#4D5E78] dark:text-[#9BA4B5] font-mono tabular-nums">
                          {proj.boardName} · {proj.components.length} parts · {proj.wires.length} wires
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadProject(proj);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#0F2143] hover:bg-[#17305F] dark:bg-[#5294FF] dark:hover:bg-[#6EA6FF] text-[#FAF7F0] dark:text-[#07080A] text-xs font-bold"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${proj.name}`}
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-white dark:bg-[#161A24] text-[#4D5E78] dark:text-[#9BA4B5] hover:text-[#C53045] hover:border-[#C53045]/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#0F2143] dark:text-[#F5F2EB]">{board.name}</h3>
                  <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5]">
                    {isHinglish ? 'Asli project banane ke liye saman ki list' : 'Real hardware shopping list for this build'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyBom}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD4C4] dark:border-[#262C38] bg-[#FAF7F1] dark:bg-[#141822] hover:border-[#0F2143] text-xs font-semibold text-[#0F2143] dark:text-[#EAE6DD]"
                >
                  {copiedBom ? <Check className="w-3.5 h-3.5 text-[#0E7D56]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedBom ? 'Copied' : 'Copy List'}
                </button>
              </div>

              <div className="border border-[#E5DEC9] dark:border-[#232833] rounded-xl divide-y divide-[#EDE6D8] dark:divide-[#1E232E] overflow-hidden bg-[#FAF7F1] dark:bg-[#12151E]">
                {bom.items.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#0F2143] dark:text-[#F5F2EB]">{item.name}</span>
                      <span className="ml-2 text-[11px] text-[#6B7A94] dark:text-[#788296]">×{item.quantity}</span>
                    </div>
                    <span className="font-mono font-semibold text-[#B86022] dark:text-[#E59A4B] tabular-nums shrink-0">
                      ~₹{item.unitPriceInr * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0F2143] dark:bg-[#16233B] text-xs font-semibold text-[#FAF7F0]">
                <span>Estimated Total Cost</span>
                <span className="font-mono tabular-nums text-[#F5C678]">
                  ~₹{bom.totalInr} / ~${bom.totalUsd}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
