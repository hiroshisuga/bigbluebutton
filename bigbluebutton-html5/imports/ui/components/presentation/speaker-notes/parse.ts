// Adapted from bigbluebutton/bbb-plugin-presentation-notes (7608f994), src/notes-renderer, LGPL-3.0.
import { NoteParagraph, NoteRun, StructuredNotes } from './types';

const colorPattern = /^#[0-9a-fA-F]{6}$/;

const parseStructuredNotes = (value: unknown): StructuredNotes | null => {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    if (!value) return null;
    try { parsed = JSON.parse(value); } catch { return null; }
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const root = parsed as { version?: unknown; paragraphs?: unknown };
  if (root.version !== 1 || !Array.isArray(root.paragraphs)) return null;
  const paragraphs: NoteParagraph[] = [];
  for (let i = 0; i < root.paragraphs.length; i += 1) {
    const candidate = root.paragraphs[i];
    if (!candidate || typeof candidate !== 'object') return null;
    const paragraph = candidate as { level?: unknown; list?: unknown; runs?: unknown };
    if (!Array.isArray(paragraph.runs)) return null;
    const runs: NoteRun[] = [];
    for (let j = 0; j < paragraph.runs.length; j += 1) {
      const candidateRun = paragraph.runs[j];
      if (!candidateRun || typeof candidateRun !== 'object') return null;
      const source = candidateRun as Record<string, unknown>;
      if (typeof source.text !== 'string') return null;
      const run: NoteRun = { text: source.text };
      (['bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript'] as const)
        .forEach((key) => { if (source[key] === true) run[key] = true; });
      if (typeof source.color === 'string' && colorPattern.test(source.color)) run.color = source.color;
      if (typeof source.highlight === 'string' && colorPattern.test(source.highlight)) run.highlight = source.highlight;
      runs.push(run);
    }
    let list: NoteParagraph['list'] = null;
    if (paragraph.list && typeof paragraph.list === 'object') {
      const source = paragraph.list as Record<string, unknown>;
      if ((source.type === 'bullet' || source.type === 'number') && typeof source.marker === 'string') {
        list = { type: source.type, marker: source.marker };
      } else return null;
    }
    const level = Number.isInteger(paragraph.level) ? Math.max(0, Math.min(8, Number(paragraph.level))) : 0;
    paragraphs.push({ level, list, runs });
  }
  return paragraphs.some((p) => p.runs.some((run) => run.text.trim())) ? { version: 1, paragraphs } : null;
};

export default parseStructuredNotes;
