import {
  BlockQuote,
  Button,
  NoticeBox,
  Section,
  TextArea,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type InterviewQuestion = {
  qidx: number;
  question: string;
  response?: string | null;
};

type InterviewData = {
  welcome_message?: string;
  questions?: InterviewQuestion[];
  read_only?: BooleanLike;
  queue_pos?: number | null;
  is_admin?: BooleanLike;
  status?: string;
  connected?: BooleanLike;
};

export const Interview = () => {
  const { act, data } = useBackend<InterviewData>();
  const { welcome_message, read_only, queue_pos, is_admin, status, connected } =
    data;
  const questions = Array.isArray(data.questions) ? data.questions : [];

  const renderStatus = (currentStatus?: string) => {
    switch (currentStatus) {
      case 'interview_approved':
        return <NoticeBox success>This interview was approved.</NoticeBox>;
      case 'interview_denied':
        return <NoticeBox danger>This interview was denied.</NoticeBox>;
      default:
        return (
          <NoticeBox info>
            Your answers have been submitted. You are position {queue_pos} in
            queue.
          </NoticeBox>
        );
    }
  };

  return (
    <Window width={500} height={600} canClose={Boolean(is_admin)}>
      <Window.Content scrollable>
        {!read_only ? (
          <Section title="Welcome!">
            <p>{welcome_message}</p>
          </Section>
        ) : (
          renderStatus(status)
        )}
        <Section
          title="Questionnaire"
          buttons={
            <span>
              <Button disabled={read_only} onClick={() => act('submit')}>
                {read_only ? 'Submitted' : 'Submit'}
              </Button>
              {Boolean(is_admin && status === 'interview_pending') && (
                <span>
                  <Button disabled={!connected} onClick={() => act('adminpm')}>
                    Admin PM
                  </Button>
                  <Button color="good" onClick={() => act('approve')}>
                    Approve
                  </Button>
                  <Button color="bad" onClick={() => act('deny')}>
                    Deny
                  </Button>
                </span>
              )}
            </span>
          }
        >
          {!read_only && (
            <p>
              Please answer the following questions, and press submit when you
              are satisfied with your answers.
              <br />
              <br />
              <b>You will not be able to edit your answers after submitting.</b>
            </p>
          )}
          {questions.map(({ qidx, question, response }) => {
            const currentResponse = response ?? '';
            return (
              <Section key={qidx} title={`Question ${qidx}`}>
                <p>{question}</p>
                {read_only ? (
                  <BlockQuote>{currentResponse || 'No response.'}</BlockQuote>
                ) : (
                  <TextArea
                    value={currentResponse}
                    fluid
                    expensive
                    height={10}
                    maxLength={500}
                    placeholder="Write your response here, max of 500 characters."
                    onChange={(value) =>
                      value !== currentResponse &&
                      act('update_answer', {
                        qidx,
                        answer: value,
                      })
                    }
                    onBlur={(value) =>
                      value !== currentResponse &&
                      act('update_answer', {
                        qidx,
                        answer: value,
                      })
                    }
                  />
                )}
              </Section>
            );
          })}
        </Section>
      </Window.Content>
    </Window>
  );
};
