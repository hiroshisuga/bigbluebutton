import { gql, useSubscription } from '@apollo/client';
import Auth from '/imports/ui/services/auth';
import type { PresentationPage } from '../../whiteboard/queries';

// nextPagesSvg is an unordered preload list. Select the exact page for the preview.
const NEXT_SLIDE = gql`
  subscription PresenterNextSlide($presentationId: String!, $num: Int!) {
    pres_page(where: { presentationId: { _eq: $presentationId }, num: { _eq: $num } }) {
      presentationId
      num
      svgUrl: urlsJson(path: "$.svg")
    }
  }
`;

type PreviewPage = Pick<PresentationPage, 'presentationId' | 'num' | 'svgUrl'>;

const useNextSlidePreview = (current?: PresentationPage) => {
  const hasNext = current && current.num < current.totalPages;
  const variables = hasNext ? { presentationId: current.presentationId, num: current.num + 1 } : undefined;
  const { data } = useSubscription<{ pres_page: PreviewPage[] }>(NEXT_SLIDE, {
    variables,
    skip: !variables,
    fetchPolicy: 'no-cache',
  });

  // Ignore results for a previous slide or deck while the subscription changes.
  if (!variables) return null;
  const next = data?.pres_page.find((page) => (
    page.presentationId === variables.presentationId && page.num === variables.num
  ));
  if (!next?.svgUrl) return null;

  return {
    presentationId: next.presentationId,
    num: next.num,
    svgUri: Auth.authenticateURL(next.svgUrl),
  };
};

export default useNextSlidePreview;
