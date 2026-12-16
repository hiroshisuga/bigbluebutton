// Adapted from bigbluebutton/bbb-plugin-presentation-notes (7608f994), src/notes-renderer, LGPL-3.0.
export interface NoteRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  superscript?: boolean;
  subscript?: boolean;
  color?: string;
  highlight?: string;
}

export interface NoteList { type: 'bullet' | 'number'; marker: string }
export interface NoteParagraph { level: number; list: NoteList | null; runs: NoteRun[] }
export interface StructuredNotes { version: 1; paragraphs: NoteParagraph[] }
