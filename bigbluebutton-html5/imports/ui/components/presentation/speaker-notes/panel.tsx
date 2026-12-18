// Note runs and paragraphs adapted from bigbluebutton/bbb-plugin-presentation-notes
// (7608f994), src/notes-renderer/component.tsx, LGPL-3.0.
import React, { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import styled from 'styled-components';
import parseStructuredNotes from './parse';
import { NoteRun } from './types';

const Panel = styled.section<{ $dark: boolean }>`
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
  padding: 1rem;
  border-left: 1px solid #888;
  color: ${({ $dark }) => ($dark ? '#f5f5f5' : '#1f2937')};
  background: ${({ $dark }) => ($dark ? '#181a1b' : '#fff')};

  header {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin-bottom: 0.75rem;
  }
  strong {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button {
    color: inherit;
    background: transparent;
    border: 1px solid currentColor;
    border-radius: 0.3rem;
    padding: 0.3rem;
    cursor: pointer;
  }
  button:disabled { opacity: 0.5; }
`;

const Body = styled.div`
  overflow-y: auto;
  white-space: pre-wrap;
  line-height: 1.55;
`;

const Paragraph = styled.div<{ $level: number; $listed: boolean }>`
  min-height: 1.55em;
  ${({ $listed, $level }) => $listed && `padding-inline-start: ${1.5 + $level * 1.25}em; text-indent: -1.5em;`}
`;

const renderRun = (run: NoteRun, key: number): React.ReactNode => {
  let content: React.ReactNode = run.text;
  if (run.bold) content = <b>{content}</b>;
  if (run.italic) content = <i>{content}</i>;
  if (run.underline) content = <u>{content}</u>;
  if (run.strikethrough) content = <s>{content}</s>;
  if (run.superscript) content = <sup>{content}</sup>;
  if (run.subscript) content = <sub>{content}</sub>;
  // LibreOffice often exports the default text color as explicit black.
  const color = !run.highlight && run.color === '#000000' ? undefined : run.color;
  return <span key={key} style={{ color, backgroundColor: run.highlight }}>{content}</span>;
};

const FONT_KEY = 'bbb.presenterView.notesFontSize';
const MIN = 10;
const MAX = 36;
const readSize = () => {
  try {
    const value = Number(window.localStorage.getItem(FONT_KEY));
    if (Number.isInteger(value) && value >= MIN && value <= MAX) return value;
  } catch { /* Storage may be disabled. */ }
  return 18;
};

interface PanelProps {
  notes: {
    slideTitle: string | null;
    speakerNotes: string | null;
    speakerNotesJson: unknown;
  } | null;
  darkTheme: boolean;
}

const NotesPanel = ({ notes, darkTheme }: PanelProps) => {
  const intl = useIntl();
  const [size, setSize] = useState(readSize);
  const resize = (delta: number) => {
    const value = Math.max(MIN, Math.min(MAX, size + delta));
    setSize(value);
    try {
      window.localStorage.setItem(FONT_KEY, String(value));
    } catch { /* Keep the in-memory setting when storage is unavailable. */ }
  };
  const structured = useMemo(() => parseStructuredNotes(notes?.speakerNotesJson), [notes?.speakerNotesJson]);
  const plain = notes && (notes.speakerNotes || intl.formatMessage({ id: 'app.presentation.noNotes' }));

  return (
    <Panel $dark={darkTheme} data-ignore-dark-theme-inline data-test="presenterNotes">
      <header>
        <strong title={notes?.slideTitle || undefined}>{notes?.slideTitle}</strong>
        <button
          type="button"
          aria-label={intl.formatMessage({ id: 'app.presentation.decreaseNotesFont' })}
          disabled={size <= MIN}
          onClick={() => resize(-2)}
        >
          A−
        </button>
        <button
          type="button"
          aria-label={intl.formatMessage({ id: 'app.presentation.increaseNotesFont' })}
          disabled={size >= MAX}
          onClick={() => resize(2)}
        >
          A+
        </button>
      </header>
      <Body style={{ fontSize: size }}>
        {structured ? structured.paragraphs.map((paragraph, index) => (
          // Paragraphs are static within a slide and the whole panel is keyed by page ID.
          // eslint-disable-next-line react/no-array-index-key
          <Paragraph key={index} $level={paragraph.level} $listed={Boolean(paragraph.list)}>
            {paragraph.list?.marker && `${paragraph.list.marker} `}
            {paragraph.runs.map(renderRun)}
          </Paragraph>
        )) : plain}
      </Body>
    </Panel>
  );
};

export default NotesPanel;
