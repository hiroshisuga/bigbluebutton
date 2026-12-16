import React from 'react';
import { gql, useQuery, useSubscription } from '@apollo/client';
import Styled from '../styles';
import NotesPanel from './panel';

// Probe the entire deck once, without downloading notes from other pages.
const HAS_NOTES = gql`
  query PresenterHasNotes($presentationId: String!) {
    pres_page_speakerNotes(
      where: { presentationId: { _eq: $presentationId }, speakerNotes: { _neq: "" } }
      limit: 1
    ) {
      presentationId
    }
  }
`;

const CURRENT_NOTES = gql`
  subscription PresenterCurrentNotes($presentationId: String!) {
    pres_page_speakerNotes(
      where: { presentationId: { _eq: $presentationId }, isCurrentPage: { _eq: true } }
    ) {
      presentationId
      pageId
      slideTitle
      speakerNotes
      speakerNotesJson
    }
  }
`;

interface PaneProps {
  presentationId: string;
  pageId: string;
  darkTheme: boolean;
  children: React.ReactNode;
}

const PresenterPanes = ({
  presentationId, pageId, darkTheme, children,
}: PaneProps) => {
  const variables = { presentationId };
  const { data } = useQuery(HAS_NOTES, { variables, fetchPolicy: 'no-cache' });
  const hasNotes = data?.pres_page_speakerNotes?.[0]?.presentationId === presentationId;
  const { data: current } = useSubscription(CURRENT_NOTES, {
    variables,
    skip: !hasNotes,
    fetchPolicy: 'no-cache',
  });

  if (!hasNotes) return <>{children}</>;

  // The slide and notes subscriptions can arrive in either order.
  const row = current?.pres_page_speakerNotes?.[0];
  const notes = row?.presentationId === presentationId && row.pageId === pageId ? row : null;
  return (
    <>
      <Styled.PresenterToolSlidesResizable
        defaultSize={{ width: '50%', height: '100%' }}
        minWidth="20%"
        maxWidth="80%"
        enable={{ right: true }}
        handleComponent={{ right: <Styled.PresenterToolResizeHandle /> }}
      >
        {children}
      </Styled.PresenterToolSlidesResizable>
      <NotesPanel key={pageId} notes={notes} darkTheme={darkTheme} />
    </>
  );
};

export default PresenterPanes;
