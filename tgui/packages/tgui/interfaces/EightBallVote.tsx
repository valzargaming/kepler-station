import { Box, Button, NoticeBox, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type EightBallAnswer = {
  answer: string;
  amount: number;
  selected?: string | BooleanLike | null;
};

type EightBallVoteData = {
  shaking?: BooleanLike;
  question?: string | null;
  answers?: EightBallAnswer[];
};

export const EightBallVote = () => {
  const { data } = useBackend<EightBallVoteData>();
  const { shaking } = data;

  return (
    <Window width={400} height={600}>
      <Window.Content>
        {!shaking ? (
          <NoticeBox>No question is currently being asked.</NoticeBox>
        ) : (
          <EightBallVoteQuestion />
        )}
      </Window.Content>
    </Window>
  );
};

const EightBallVoteQuestion = () => {
  const { act, data } = useBackend<EightBallVoteData>();
  const { question } = data;
  const answers = Array.isArray(data.answers) ? data.answers : [];

  return (
    <Section>
      <Box bold textAlign="center" fontSize="16px" m={1}>
        &quot;{question}&quot;
      </Box>
      <Stack>
        {answers.map((answer) => {
          const isSelected =
            typeof answer.selected === 'string'
              ? answer.selected === answer.answer
              : Boolean(answer.selected);
          return (
            <Stack.Item key={answer.answer} grow basis={0}>
              <Button
                fluid
                bold
                selected={isSelected}
                fontSize="16px"
                lineHeight="24px"
                textAlign="center"
                mb={1}
                onClick={() =>
                  act('vote', {
                    answer: answer.answer,
                  })
                }
              >
                {toTitleCase(answer.answer)}
              </Button>
              <Box bold textAlign="center" fontSize="30px">
                {answer.amount}
              </Box>
            </Stack.Item>
          );
        })}
      </Stack>
    </Section>
  );
};
