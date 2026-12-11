import { CARD_HEADER_HEIGHT, CARD_ROW_HEIGHT, type LayoutClusterBox, type LayoutEdgeGeometry, type SchemaMapLayoutResult } from './elkLayout.ts';
import type {
  SchemaMapClusterId,
  SchemaMapEdgeModel,
  SchemaMapModel,
  SchemaMapNodeModel,
  SchemaMapResolvedLod
} from './schemaGraphModel.ts';

export interface EditorialExportInput {
  orgKey: string;
  dataspace: string;
  dataspacePrefix?: string;
  model: SchemaMapModel;
  layout: SchemaMapLayoutResult;
  lod: SchemaMapResolvedLod;
  mode?: 'light' | 'dark';
  exportedAtIso?: string;
}

interface ExportPalette {
  canvasBg: string;
  surface: string;
  headerBg: string;
  clusterBg: string;
  border: string;
  borderStrong: string;
  text: string;
  textSec: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  rt: string;
  warn: string;
  edgeOfficial: string;
  edgeInferred: string;
  edgeInactive: string;
}

const LIGHT_PALETTE: ExportPalette = {
  canvasBg: '#f6f7f9',
  surface: '#ffffff',
  headerBg: '#f8fafc',
  clusterBg: '#eef2f7',
  border: '#d6dde8',
  borderStrong: '#b8c5d9',
  text: '#111827',
  textSec: '#475569',
  textMuted: '#64748b',
  accent: '#0b57d0',
  accentSoft: '#e8f0fe',
  rt: '#0f766e',
  warn: '#b45309',
  edgeOfficial: '#475569',
  edgeInferred: '#0f766e',
  edgeInactive: '#94a3b8'
};

const DARK_PALETTE: ExportPalette = {
  canvasBg: '#0e1117',
  surface: '#151a23',
  headerBg: '#1b2230',
  clusterBg: '#111621',
  border: '#252e3d',
  borderStrong: '#374459',
  text: '#f1f5f9',
  textSec: '#a6b4c8',
  textMuted: '#8293ab',
  accent: '#60a5fa',
  accentSoft: '#1b2a44',
  rt: '#2dd4bf',
  warn: '#f59e0b',
  edgeOfficial: '#94a3b8',
  edgeInferred: '#2dd4bf',
  edgeInactive: '#64748b'
};

export function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateLabel(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

function clusterAccentColor(clusterId: SchemaMapClusterId, p: ExportPalette): string {
  if (clusterId === 'identity') return p.rt;
  if (clusterId === 'profile') return p.accent;
  if (clusterId === 'engagement' || clusterId === 'ci') return p.warn;
  return p.textMuted;
}

function renderFieldRowsSvg(
  node: SchemaMapNodeModel,
  box: { x: number; y: number; width: number; height: number },
  p: ExportPalette
): string[] {
  const parts: string[] = [];
  node.visibleRows.forEach((row, idx) => {
    const rowY = box.y + CARD_HEADER_HEIGHT + idx * CARD_ROW_HEIGHT;
    const roleTag = row.role === 'pk' ? 'PK' : row.role === 'fk' ? 'FK' : '';
    const tagColor = row.role === 'pk' ? p.accent : p.warn;
    if (roleTag) {
      parts.push(
        `<text x="${box.x + 12}" y="${rowY + 16}" font-size="9" font-weight="700" fill="${tagColor}" font-family="ui-monospace, Consolas, monospace">${roleTag}</text>`
      );
    }
    const fieldLabel = escapeXml(truncateLabel(row.field.name, row.qualifierName ? 19 : 23));
    const fieldX = roleTag ? box.x + 34 : box.x + 12;
    parts.push(
      `<text x="${fieldX}" y="${rowY + 16}" font-size="10.5" fill="${p.text}" font-family="ui-monospace, Consolas, monospace">${fieldLabel}</text>`
    );
    if (row.qualifierName) {
      parts.push(
        `<rect x="${box.x + box.width - 68}" y="${rowY + 5}" width="22" height="14" rx="3" fill="${p.accentSoft}"/>`,
        `<text x="${box.x + box.width - 57}" y="${rowY + 15}" text-anchor="middle" font-size="8.5" font-weight="600" fill="${p.rt}" font-family="ui-monospace, Consolas, monospace">KQ</text>`
      );
    }
    const shortType = escapeXml(truncateLabel(row.field.type || '', 8));
    parts.push(
      `<text x="${box.x + box.width - 10}" y="${rowY + 16}" text-anchor="end" font-size="9.5" fill="${p.textMuted}" font-family="ui-monospace, Consolas, monospace">${shortType}</text>`
    );
  });
  if (node.hiddenRowCount > 0) {
    const footY = box.y + box.height - 10;
    parts.push(
      `<text x="${box.x + 12}" y="${footY}" font-size="9.5" fill="${p.textMuted}" font-family="system-ui, -apple-system, sans-serif">+ ${node.hiddenRowCount} more fields</text>`
    );
  }
  return parts;
}

function renderNodeSvg(
  node: SchemaMapNodeModel,
  box: { x: number; y: number; width: number; height: number },
  lod: SchemaMapResolvedLod,
  p: ExportPalette
): string {
  const accent = clusterAccentColor(node.clusterId, p);
  const titleText = escapeXml(truncateLabel(node.object.displayName || node.object.name, 26));
  const apiText = escapeXml(truncateLabel(node.object.name, 31));
  const kindBadge = node.object.kind.toUpperCase();
  const bodyParts =
    lod === 'overview'
      ? [
          `<text x="${box.x + 12}" y="${box.y + CARD_HEADER_HEIGHT + 14}" font-size="10" fill="${p.textSec}" font-family="ui-monospace, Consolas, monospace">${escapeXml(`${node.pkCount} PK · ${node.fkCount} FK · ${node.object.fields.length} fields`)}</text>`
        ]
      : renderFieldRowsSvg(node, box, p);

  return [
    `<g data-node-id="${escapeXml(node.id)}">`,
    `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="6" fill="${p.surface}" stroke="${node.isInDataGraph ? p.rt : p.borderStrong}" stroke-width="${node.isInDataGraph ? 1.5 : 1}"/>`,
    `<path d="M ${box.x} ${box.y + 6} A 6 6 0 0 1 ${box.x + 6} ${box.y} H ${box.x + box.width - 6} A 6 6 0 0 1 ${box.x + box.width} ${box.y + 6} V ${box.y + CARD_HEADER_HEIGHT} H ${box.x} Z" fill="${p.headerBg}"/>`,
    `<rect x="${box.x}" y="${box.y + 6}" width="3" height="${CARD_HEADER_HEIGHT - 12}" rx="1.5" fill="${accent}"/>`,
    `<line x1="${box.x}" y1="${box.y + CARD_HEADER_HEIGHT}" x2="${box.x + box.width}" y2="${box.y + CARD_HEADER_HEIGHT}" stroke="${p.border}" stroke-width="1"/>`,
    `<text x="${box.x + 12}" y="${box.y + 20}" font-size="12" font-weight="600" fill="${p.text}" font-family="system-ui, -apple-system, sans-serif">${titleText}</text>`,
    `<text x="${box.x + 12}" y="${box.y + 37}" font-size="10" fill="${p.textMuted}" font-family="ui-monospace, Consolas, monospace">${apiText}</text>`,
    `<rect x="${box.x + box.width - 42}" y="${box.y + 10}" width="32" height="16" rx="3" fill="${p.accentSoft}"/>`,
    `<text x="${box.x + box.width - 26}" y="${box.y + 21}" text-anchor="middle" font-size="9" font-weight="600" fill="${p.accent}" font-family="ui-monospace, Consolas, monospace">${kindBadge}</text>`,
    ...bodyParts,
    '</g>'
  ].join('\n');
}

function renderClusterSvg(c: LayoutClusterBox, palette: ExportPalette): string {
  const accent = clusterAccentColor(c.id, palette);
  return [
    `<g data-cluster="${escapeXml(c.id)}">`,
    `<rect x="${c.x}" y="${c.y}" width="${c.width}" height="${c.height}" rx="8" fill="${palette.clusterBg}" stroke="${palette.border}" stroke-width="1"/>`,
    `<circle cx="${c.x + 14}" cy="${c.y + 18}" r="3.5" fill="${accent}"/>`,
    `<text x="${c.x + 24}" y="${c.y + 22}" font-size="10.5" font-weight="700" letter-spacing="0.06em" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">${escapeXml(c.label.toUpperCase())}</text>`,
    '</g>'
  ].join('\n');
}

function renderEdgeSvg(
  geom: LayoutEdgeGeometry,
  edge: SchemaMapEdgeModel | undefined,
  palette: ExportPalette
): string {
  if (!edge) return '';
  const stroke = edge.inactive
    ? palette.edgeInactive
    : edge.source === 'inferred'
      ? palette.edgeInferred
      : edge.isInDataGraph
        ? palette.rt
        : palette.edgeOfficial;
  const dash = edge.source === 'inferred' ? ' stroke-dasharray="5 4"' : edge.inactive ? ' stroke-dasharray="2 3"' : '';
  return [
    `<g data-edge-id="${escapeXml(edge.id)}">`,
    `<path d="${geom.pathD}" fill="none" stroke="${stroke}" stroke-width="1.4"${dash} stroke-linecap="round" stroke-linejoin="round"/>`,
    `<rect x="${geom.labelX - 16}" y="${geom.labelY - 9}" width="32" height="18" rx="4" fill="${palette.canvasBg}" stroke="${palette.border}" stroke-width="1"/>`,
    `<text x="${geom.labelX}" y="${geom.labelY + 3.5}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${stroke}" font-family="ui-monospace, Consolas, monospace">${escapeXml(edge.cardinalityLabel)}</text>`,
    '</g>'
  ].join('\n');
}

function renderLegendSvg(legendX: number, legendY: number, palette: ExportPalette): string {
  return [
    `<g data-legend="true" transform="translate(${legendX}, ${legendY})">`,
    `<line x1="0" y1="14" x2="24" y2="14" stroke="${palette.edgeOfficial}" stroke-width="1.5"/>`,
    `<text x="30" y="18" font-size="10.5" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">Official Relationship</text>`,
    `<line x1="168" y1="14" x2="192" y2="14" stroke="${palette.edgeInferred}" stroke-width="1.5" stroke-dasharray="5 4"/>`,
    `<text x="198" y="18" font-size="10.5" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">Inferred UnifiedLink</text>`,
    `<text x="348" y="18" font-size="10" font-weight="700" fill="${palette.accent}" font-family="ui-monospace, Consolas, monospace">PK</text>`,
    `<text x="366" y="18" font-size="10.5" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">Primary Key</text>`,
    `<text x="454" y="18" font-size="10" font-weight="700" fill="${palette.warn}" font-family="ui-monospace, Consolas, monospace">FK</text>`,
    `<text x="472" y="18" font-size="10.5" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">Foreign Key</text>`,
    `<text x="562" y="18" font-size="10" font-weight="700" fill="${palette.rt}" font-family="ui-monospace, Consolas, monospace">KQ</text>`,
    `<text x="580" y="18" font-size="10.5" fill="${palette.textSec}" font-family="system-ui, -apple-system, sans-serif">Key Qualifier Paired</text>`,
    '</g>'
  ].join('\n');
}

function computeEditorialExportBox(layout: EditorialExportInput['layout'], legendHeight: number) {
  const pad = 16;
  let minX = 0;
  let minY = 0;
  let maxX = layout.bounds.width;
  let maxY = layout.bounds.height;
  for (const c of layout.clusters) {
    minX = Math.min(minX, c.x - pad);
    minY = Math.min(minY, c.y - pad);
    maxX = Math.max(maxX, c.x + c.width + pad);
    maxY = Math.max(maxY, c.y + c.height + pad);
  }
  for (const b of layout.nodes.values()) {
    minX = Math.min(minX, b.x - pad);
    minY = Math.min(minY, b.y - pad);
    maxX = Math.max(maxX, b.x + b.width + pad);
    maxY = Math.max(maxY, b.y + b.height + pad);
  }
  for (const e of layout.edges) {
    minX = Math.min(minX, e.labelX - 20 - pad);
    minY = Math.min(minY, e.labelY - 12 - pad);
    maxX = Math.max(maxX, e.labelX + 20 + pad);
    maxY = Math.max(maxY, e.labelY + 12 + pad);
    for (const pt of e.points) {
      minX = Math.min(minX, pt.x - pad);
      minY = Math.min(minY, pt.y - pad);
      maxX = Math.max(maxX, pt.x + pad);
      maxY = Math.max(maxY, pt.y + pad);
    }
  }
  const width = Math.max(880, maxX - minX);
  const height = Math.max(520, maxY - minY + legendHeight);
  return { minX, minY, width, height };
}

/**
 * Generate a clean, print-ready editorial SVG diagram (4px grid, hairline borders,
 * orthogonal `r=8` connectors, masked cardinality pills, accessible `<title>`/`<desc>`,
 * and bottom legend).
 */
export function buildEditorialSvg(input: EditorialExportInput): string {
  const palette = input.mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const legendHeight = 44;
  const box = computeEditorialExportBox(input.layout, legendHeight);
  const edgeById = new Map(input.model.edges.map((e) => [e.id, e]));

  const title = `Data 360 Schema Map — ${input.dataspace} (${input.orgKey})`;
  const desc = `${input.model.nodes.length} objects and ${input.model.edges.length} relationships in Data Space ${input.dataspace}.`;

  const clusterSvg = input.layout.clusters.map((c) => renderClusterSvg(c, palette)).join('\n');
  const edgeSvg = input.layout.edges.map((geom) => renderEdgeSvg(geom, edgeById.get(geom.edgeId), palette)).join('\n');
  const nodeSvg = input.model.nodes
    .map((node) => {
      const nBox = input.layout.nodes.get(node.id);
      return nBox ? renderNodeSvg(node, nBox, input.lod, palette) : '';
    })
    .join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}" viewBox="${box.minX} ${box.minY} ${box.width} ${box.height}" role="img">`,
    `<title>${escapeXml(title)}</title>`,
    `<desc>${escapeXml(desc)}</desc>`,
    `<rect x="${box.minX}" y="${box.minY}" width="${box.width}" height="${box.height}" fill="${palette.canvasBg}"/>`,
    clusterSvg,
    edgeSvg,
    nodeSvg,
    renderLegendSvg(box.minX + 24, box.minY + box.height - legendHeight + 8, palette),
    '</svg>'
  ].join('\n');
}

/**
 * Generate a self-contained single-file editorial HTML diagram document suitable for
 * design reviews, documentation, and printing (zero external network assets).
 */
export function buildEditorialHtml(input: EditorialExportInput): string {
  const palette = input.mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const svg = buildEditorialSvg(input);
  const stamp = input.exportedAtIso ?? new Date().toISOString();
  const prefixLabel = input.dataspacePrefix ? ` · prefix ${input.dataspacePrefix}` : '';
  const heading = `Data 360 Schema Map — ${input.dataspace}`;
  const subtitle = `${input.orgKey}${prefixLabel} · ${input.model.nodes.length} objects · ${input.model.edges.length} relationships · Exported ${stamp}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeXml(heading)}</title>
<style>
  :root { color-scheme: ${input.mode === 'dark' ? 'dark' : 'light'}; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: ${palette.canvasBg}; color: ${palette.text}; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; padding-bottom: 14px; margin-bottom: 16px; border-bottom: 1px solid ${palette.border}; }
  h1 { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: -0.01em; }
  .meta { font-size: 12px; color: ${palette.textSec}; font-family: ui-monospace, Consolas, monospace; }
  .diagram-frame { overflow: auto; border: 1px solid ${palette.border}; border-radius: 8px; background: ${palette.canvasBg}; }
  .diagram-frame svg { display: block; max-width: none; }
  @media print { body { padding: 0; } .diagram-frame { border: none; } }
</style>
</head>
<body>
  <header>
    <h1>${escapeXml(heading)}</h1>
    <div class="meta">${escapeXml(subtitle)}</div>
  </header>
  <main class="diagram-frame">
    ${svg}
  </main>
</body>
</html>`;
}
