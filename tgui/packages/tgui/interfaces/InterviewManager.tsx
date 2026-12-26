import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OpenInterviewEntry = {
  id: number;
  ckey: string;
  status: string;
  queued?: BooleanLike;
  disconnected?: BooleanLike;
};

type ClosedInterviewEntry = {
  id: number;
  ckey: string;
  status: string;
  disconnected?: BooleanLike;
};

type InterviewManagerData = {
  open_interviews?: OpenInterviewEntry[];
  closed_interviews?: ClosedInterviewEntry[];
};

const statusColorMap = (status: string): string | undefined => {
  switch (status) {
    case 'interview_approved':
      return 'good';
    case 'interview_denied':
      return 'bad';
    case 'interview_pending':
      return 'average';
    default:
      return undefined;
  }
};

export const InterviewManager = () => {
  const { act, data } = useBackend<InterviewManagerData>();
  const openInterviews = Array.isArray(data.open_interviews)
    ? data.open_interviews
    : [];
  const closedInterviews = Array.isArray(data.closed_interviews)
    ? data.closed_interviews
    : [];

  return (
    <Window width={500} height={600}>
      <Window.Content scrollable>
        <Section title="Active Interviews">
          {openInterviews.map(({ id, ckey, status, queued, disconnected }) => (
            <Button
              key={id}
              color={queued ? 'default' : statusColorMap(status)}
              onClick={() => act('open', { id })}
            >
              {ckey + (disconnected ? ' (DC)' : '')}
            </Button>
          ))}
        </Section>
        <Section title="Closed Interviews">
          {closedInterviews.map(({ id, ckey, status, disconnected }) => (
            <Button
              key={id}
              color={statusColorMap(status)}
              onClick={() => act('open', { id })}
            >
              {ckey + (disconnected ? ' (DC)' : '')}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
