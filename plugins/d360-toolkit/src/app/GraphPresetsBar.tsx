import type { DataGraphLookupKey, DataGraphPresetRecord, DataGraphSummary } from '../shared/types.ts';
import { DEFAULT_DATASPACE } from '../shared/types.ts';

export interface GraphPresetsBarProps {
  selectedGraph: DataGraphSummary | null;
  dataspace: string;
  mode: 'lookup' | 'id';
  recordId: string;
  lookupKeys: DataGraphLookupKey[];
  presetName: string;
  setPresetName: (name: string) => void;
  activePresetId: string | null;
  presets: DataGraphPresetRecord[];
  totalPresetCount: number;
  showAllSpaces: boolean;
  onToggleAllSpaces: (next: boolean) => void;
  onSavePreset: (options?: { overwriteId?: string }) => Promise<void>;
  onApplyPreset: (preset: DataGraphPresetRecord) => Promise<void>;
  onDeletePreset: (preset: DataGraphPresetRecord) => Promise<void>;
  onClearActivePreset?: () => void;
}

export function buildSuggestedPresetName(
  selectedGraph: DataGraphSummary | null,
  mode: 'lookup' | 'id',
  recordId: string,
  lookupKeys: readonly DataGraphLookupKey[]
): string {
  if (!selectedGraph) return '';
  if (mode === 'id' && recordId.trim()) {
    return `${selectedGraph.entityName} · ${recordId.trim().slice(0, 24)}`;
  }
  const firstFilled = lookupKeys.find((k) => k.fieldPath.trim() && k.value.trim());
  if (firstFilled) {
    const fieldShort = firstFilled.fieldPath.split('.').pop() || firstFilled.fieldPath;
    return `${selectedGraph.entityName} · ${fieldShort}=${firstFilled.value.trim().slice(0, 24)}`;
  }
  return `${selectedGraph.entityName} lookup`;
}

/**
 * Compact Data Graph Preset manager backed by a combobox selector supporting
 * save, update, load, and deleting the currently selected preset.
 */
export function GraphPresetsBar({
  selectedGraph,
  dataspace,
  mode,
  recordId,
  lookupKeys,
  presetName,
  setPresetName,
  activePresetId,
  presets,
  totalPresetCount,
  showAllSpaces,
  onToggleAllSpaces,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onClearActivePreset
}: GraphPresetsBarProps) {
  const suggestedName = buildSuggestedPresetName(selectedGraph, mode, recordId, lookupKeys);
  const activePreset = activePresetId ? presets.find((p) => p.id === activePresetId) ?? null : null;

  return (
    <div className="d360-preset-bar" data-testid="d360-preset-bar">
      <div className="d360-preset-controls">
        <span className="d360-section-label">Presets</span>
        <input
          className="d360-input d360-preset-input"
          aria-label="Preset name"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && selectedGraph) {
              e.preventDefault();
              void onSavePreset();
            }
          }}
          placeholder="Preset name..."
          title={suggestedName ? `Leave blank to save as "${suggestedName}"` : 'Enter a preset name'}
        />
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          onClick={() => void onSavePreset()}
          disabled={!selectedGraph}
          title={
            suggestedName
              ? `Save current ${mode === 'id' ? 'ID' : 'lookup'} config as "${presetName.trim() || suggestedName}"`
              : 'Save current lookup as a reusable preset'
          }
        >
          ★ Save Preset
        </button>

        {activePreset && (
          <button
            type="button"
            className="d360-btn d360-btn-sm"
            disabled={!selectedGraph}
            title={`Overwrite "${activePreset.name}" with current settings`}
            onClick={() => void onSavePreset({ overwriteId: activePreset.id })}
          >
            Update “{activePreset.name}”
          </button>
        )}

        {totalPresetCount > 0 && (
          <div className="d360-preset-load-group">
            <select
              className="d360-input"
              aria-label="Load Data Graph preset"
              value={activePreset?.id ?? ''}
              onChange={(e) => {
                const selectedId = e.target.value;
                if (!selectedId) {
                  onClearActivePreset?.();
                  return;
                }
                const found = presets.find((p) => p.id === selectedId);
                if (found) void onApplyPreset(found);
              }}
            >
              <option value="">Load Preset ({presets.length})…</option>
              {presets.map((p) => {
                const pSpace = p.dataspace || DEFAULT_DATASPACE;
                return (
                  <option key={p.id} value={p.id}>
                    {pSpace !== dataspace ? `${p.name} [${pSpace}]` : p.name}
                  </option>
                );
              })}
            </select>
            {activePreset && (
              <button
                type="button"
                className="d360-btn d360-btn-sm d360-btn-danger"
                aria-label={`Delete preset ${activePreset.name}`}
                title={`Delete preset "${activePreset.name}"`}
                onClick={() => void onDeletePreset(activePreset)}
              >
                Delete
              </button>
            )}
            <label className="d360-preset-allspaces">
              <input
                type="checkbox"
                checked={showAllSpaces}
                onChange={(e) => onToggleAllSpaces(e.target.checked)}
              />
              <span>All spaces ({totalPresetCount})</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
