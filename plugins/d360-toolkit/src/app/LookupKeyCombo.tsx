import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type {
  DataGraphNode,
  DataGraphSummary,
  SchemaCatalog
} from '../shared/types.ts';

export interface LookupFieldOption {
  name: string;
  displayName?: string;
  type?: string;
  isKey?: boolean;
  fromGraph?: boolean;
}

export interface LookupObjectOption {
  name: string;
  displayName?: string;
  kind?: string;
  inGraph: boolean;
  isRoot?: boolean;
  fields: LookupFieldOption[];
}

export interface GraphLookupCatalog {
  objects: LookupObjectOption[];
  byObjectLower: Map<string, LookupObjectOption>;
}

export function splitLookupFieldPath(fieldPath: string): { objectName: string; fieldName: string } {
  const raw = fieldPath ?? '';
  const dotIdx = raw.indexOf('.');
  if (dotIdx === -1) {
    return { objectName: raw.trim(), fieldName: '' };
  }
  return {
    objectName: raw.slice(0, dotIdx).trim(),
    fieldName: raw.slice(dotIdx + 1).trim()
  };
}

export function joinLookupFieldPath(objectName: string, fieldName: string): string {
  const cleanObj = objectName.trim();
  const cleanField = fieldName.trim();
  if (!cleanObj && !cleanField) return '';
  if (!cleanField) return cleanObj;
  return `${cleanObj}.${cleanField}`;
}

/**
 * Builds an ordered list of lookup objects and fields strictly attached/selected in
 * the selected Data Graph (rootNode hierarchy, primaryObjectName, and lookupCandidates).
 * Schema Catalog metadata is used ONLY to enrich displayName/type/key metadata for
 * objects and fields that are already attached to the Data Graph — never to add
 * unattached objects or unselected fields.
 */
export function buildGraphLookupCatalog(
  selectedGraph: DataGraphSummary | null,
  catalog: SchemaCatalog | null
): GraphLookupCatalog {
  const objectMap = new Map<
    string,
    { option: LookupObjectOption; fieldsByLower: Map<string, LookupFieldOption>; order: number }
  >();
  let nextOrder = 0;

  const ensureGraphObject = (name: string, isRoot = false) => {
    const clean = name.trim();
    if (!clean || clean === 'Unknown__dlm') return null;
    const key = clean.toLowerCase();
    let entry = objectMap.get(key);
    if (!entry) {
      entry = {
        option: {
          name: clean,
          inGraph: true,
          isRoot,
          fields: []
        },
        fieldsByLower: new Map(),
        order: nextOrder++
      };
      objectMap.set(key, entry);
    } else if (isRoot) {
      entry.option.isRoot = true;
    }
    return entry;
  };

  const addGraphField = (
    entry: { option: LookupObjectOption; fieldsByLower: Map<string, LookupFieldOption> },
    field: LookupFieldOption
  ) => {
    const cleanName = field.name.trim();
    if (!cleanName) return;
    const key = cleanName.toLowerCase();
    const existing = entry.fieldsByLower.get(key);
    if (!existing) {
      const created: LookupFieldOption = { ...field, name: cleanName, fromGraph: true };
      entry.fieldsByLower.set(key, created);
      entry.option.fields.push(created);
      return;
    }
    if (field.isKey) existing.isKey = true;
    if (field.fromGraph) existing.fromGraph = true;
    if (!existing.type && field.type) existing.type = field.type;
    if (!existing.displayName && field.displayName) existing.displayName = field.displayName;
  };

  if (selectedGraph) {
    const walkNode = (node: DataGraphNode, depth: number) => {
      const entry = ensureGraphObject(node.objectName, depth === 0);
      if (entry) {
        const keySet = new Set(node.keyFields.map((f) => f.toLowerCase()));
        for (const kf of node.keyFields) {
          addGraphField(entry, { name: kf, isKey: true, fromGraph: true });
        }
        for (const f of node.fields) {
          addGraphField(entry, { name: f, isKey: keySet.has(f.toLowerCase()), fromGraph: true });
        }
      }
      for (const child of node.children) {
        walkNode(child, depth + 1);
      }
    };

    if (selectedGraph.rootNode) {
      walkNode(selectedGraph.rootNode, 0);
    }
    if (selectedGraph.primaryObjectName) {
      ensureGraphObject(selectedGraph.primaryObjectName, true);
    }
    for (const candidate of selectedGraph.lookupCandidates) {
      const { objectName, fieldName } = splitLookupFieldPath(candidate);
      const entry = ensureGraphObject(objectName, false);
      if (entry && fieldName) {
        addGraphField(entry, { name: fieldName, isKey: true, fromGraph: true });
      }
    }
  }

  // Enrich ONLY objects & fields already attached to the selected Data Graph with catalog metadata.
  if (catalog && objectMap.size > 0) {
    for (const obj of catalog.objects) {
      const entry = objectMap.get(obj.name.toLowerCase());
      if (!entry) continue;
      if (!entry.option.displayName && obj.displayName) {
        entry.option.displayName = obj.displayName;
      }
      if (!entry.option.kind) {
        entry.option.kind = obj.kind.toUpperCase();
      }
      for (const f of obj.fields) {
        const existingField = entry.fieldsByLower.get(f.name.toLowerCase());
        if (!existingField) continue;
        if (!existingField.type && f.type) existingField.type = f.type;
        if (!existingField.displayName && f.displayName) existingField.displayName = f.displayName;
        if (f.isPrimaryKey || f.isForeignKey) existingField.isKey = true;
      }
    }
  }

  const objects = Array.from(objectMap.values())
    .sort((a, b) => {
      if (Boolean(a.option.isRoot) !== Boolean(b.option.isRoot)) return a.option.isRoot ? -1 : 1;
      return a.order - b.order;
    })
    .map(({ option }) => ({
      ...option,
      fields: [...option.fields].sort((a, b) => {
        if (Boolean(a.isKey) !== Boolean(b.isKey)) return a.isKey ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
    }));

  const byObjectLower = new Map<string, LookupObjectOption>();
  for (const obj of objects) {
    byObjectLower.set(obj.name.toLowerCase(), obj);
  }

  return { objects, byObjectLower };
}

export interface ComboOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: 'accent' | 'rt' | 'muted';
}

function SearchableCombo({
  value,
  options,
  placeholder,
  ariaLabel,
  disabled,
  emptyText,
  inputRef,
  onChange,
  onSelect
}: {
  value: string;
  options: ComboOption[];
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
  emptyText: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onChange: (next: string) => void;
  onSelect: (selectedValue: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [filtering, setFiltering] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const filtered = useMemo(() => {
    const q = filtering ? value.trim().toLowerCase() : '';
    if (!q) return options.slice(0, 120);
    return options
      .filter(
        (opt) =>
          opt.label.toLowerCase().includes(q) ||
          opt.value.toLowerCase().includes(q) ||
          (opt.subtitle?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 120);
  }, [options, value, filtering]);

  useEffect(() => {
    if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setFiltering(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const pickOption = (opt: ComboOption) => {
    setOpen(false);
    setFiltering(false);
    onSelect(opt.value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter' && open && filtered[activeIndex]) {
      e.preventDefault();
      pickOption(filtered[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setFiltering(false);
    }
  };

  return (
    <div className="d360-combo" ref={rootRef}>
      <div className="d360-combo-control">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          className="d360-input d360-combo-input"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              setFiltering(false);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setFiltering(true);
            setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          tabIndex={-1}
          className="d360-combo-toggle"
          aria-label={`Toggle ${ariaLabel} list`}
          disabled={disabled}
          onMouseDown={(e) => {
            e.preventDefault();
            if (disabled) return;
            setOpen((prev) => !prev);
            setFiltering(false);
          }}
        >
          ▾
        </button>
      </div>

      {open && !disabled && (
        <div id={listboxId} role="listbox" aria-label={`${ariaLabel} options`} className="d360-combo-menu">
          {filtered.length === 0 ? (
            <div className="d360-combo-empty">{emptyText}</div>
          ) : (
            filtered.map((opt, idx) => (
              <div
                key={opt.value}
                role="option"
                aria-selected={opt.value.toLowerCase() === value.trim().toLowerCase()}
                className={`d360-combo-option${idx === activeIndex ? ' highlighted' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pickOption(opt);
                }}
              >
                <div className="d360-combo-option-main">
                  <span className="d360-combo-option-label">{opt.label}</span>
                  {opt.subtitle && <span className="d360-combo-option-sub">{opt.subtitle}</span>}
                </div>
                {opt.badge && (
                  <span
                    className={`d360-badge ${
                      opt.badgeTone === 'rt'
                        ? 'd360-badge-rt'
                        : opt.badgeTone === 'accent'
                          ? 'd360-badge-ds'
                          : 'd360-badge-muted'
                    }`}
                  >
                    {opt.badge}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export interface LookupKeyRowProps {
  index: number;
  fieldPath: string;
  value: string;
  lookupCatalog: GraphLookupCatalog;
  canRemove: boolean;
  onChangeFieldPath: (nextFieldPath: string) => void;
  onChangeValue: (nextValue: string) => void;
  onRemove: () => void;
}

/**
 * Two-step pre-loaded Object -> Field combo selector + lookup value input for Data Graph queries.
 * Lists only objects attached to the selected Data Graph and only fields selected on that graph.
 */
export function LookupKeyRow({
  index,
  fieldPath,
  value,
  lookupCatalog,
  canRemove,
  onChangeFieldPath,
  onChangeValue,
  onRemove
}: LookupKeyRowProps) {
  const { objectName, fieldName } = splitLookupFieldPath(fieldPath);
  const fieldInputRef = useRef<HTMLInputElement | null>(null);

  const selectedObject = objectName
    ? lookupCatalog.byObjectLower.get(objectName.toLowerCase()) ?? null
    : null;

  const objectOptions = useMemo<ComboOption[]>(
    () =>
      lookupCatalog.objects.map((obj) => ({
        value: obj.name,
        label: obj.name,
        subtitle: obj.displayName && obj.displayName !== obj.name ? obj.displayName : undefined,
        badge: `${obj.isRoot ? 'Root' : 'Graph'} · ${obj.fields.length}f`,
        badgeTone: obj.isRoot ? 'rt' : 'accent'
      })),
    [lookupCatalog.objects]
  );

  const fieldOptions = useMemo<ComboOption[]>(() => {
    if (!selectedObject) return [];
    return selectedObject.fields.map((f) => ({
      value: f.name,
      label: f.name,
      subtitle: f.displayName && f.displayName !== f.name ? f.displayName : undefined,
      badge: f.isKey ? (f.type ? `KEY · ${f.type}` : 'KEY') : f.type,
      badgeTone: f.isKey ? 'accent' : 'muted'
    }));
  }, [selectedObject]);

  const handleSelectObject = (nextObj: string) => {
    const nextMeta = lookupCatalog.byObjectLower.get(nextObj.toLowerCase());
    const fieldStillValid =
      Boolean(fieldName) &&
      Boolean(nextMeta?.fields.some((f) => f.name.toLowerCase() === fieldName.toLowerCase()));
    const nextField = fieldStillValid ? fieldName : '';
    onChangeFieldPath(joinLookupFieldPath(nextObj, nextField));
    if (!nextField) {
      requestAnimationFrame(() => fieldInputRef.current?.focus());
    }
  };

  return (
    <div className="d360-lookup-row" data-testid={`d360-lookup-row-${index}`}>
      <div className="d360-lookup-object-col">
        <SearchableCombo
          value={objectName}
          options={objectOptions}
          ariaLabel={index === 0 ? 'Lookup object' : `Lookup object ${index + 1}`}
          placeholder="Select graph object (DMO)…"
          emptyText="No matching Data Graph objects — type a custom DMO name"
          onChange={(nextObj) => onChangeFieldPath(joinLookupFieldPath(nextObj, fieldName))}
          onSelect={handleSelectObject}
        />
      </div>

      <span className="d360-lookup-sep" aria-hidden="true">
        .
      </span>

      <div className="d360-lookup-field-col">
        <SearchableCombo
          inputRef={fieldInputRef}
          value={fieldName}
          options={fieldOptions}
          ariaLabel={index === 0 ? 'Lookup field' : `Lookup field ${index + 1}`}
          disabled={!objectName}
          placeholder={!objectName ? 'Select object first…' : 'Select graph field…'}
          emptyText={
            selectedObject && selectedObject.fields.length === 0
              ? 'No fields selected for this object in the Data Graph'
              : 'No matching graph fields — type a custom field name'
          }
          onChange={(nextField) => onChangeFieldPath(joinLookupFieldPath(objectName, nextField))}
          onSelect={(nextField) => onChangeFieldPath(joinLookupFieldPath(objectName, nextField))}
        />
      </div>

      <span className="d360-lookup-sep" aria-hidden="true">
        =
      </span>

      <input
        className="d360-input d360-lookup-val"
        value={value}
        onChange={(e) => onChangeValue(e.target.value)}
        placeholder="Lookup value..."
      />

      {canRemove && (
        <button
          type="button"
          className="d360-btn d360-btn-sm"
          aria-label={`Remove lookup key ${index + 1}`}
          onClick={onRemove}
        >
          ×
        </button>
      )}
    </div>
  );
}
