import { Box, Button, LabeledList, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { decodeHtmlEntities } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type EngravedMessageData = {
  admin_mode?: BooleanLike;
  creator_key?: string;
  creator_name?: string;
  has_liked?: BooleanLike;
  has_disliked?: BooleanLike;
  hidden_message?: string;
  is_creator?: BooleanLike;
  num_likes?: number;
  num_dislikes?: number;
  realdate?: string;
};

export const EngravedMessage = () => {
  const { act, data } = useBackend<EngravedMessageData>();
  const {
    admin_mode,
    creator_key,
    creator_name,
    has_liked,
    has_disliked,
    hidden_message = '',
    is_creator,
    num_likes = 0,
    num_dislikes = 0,
    realdate,
  } = data;

  return (
    <Window width={600} height={300}>
      <Window.Content scrollable>
        <Section>
          <Box bold textAlign="center" fontSize="20px" mb={2}>
            {decodeHtmlEntities(hidden_message)}
          </Box>
          <Stack>
            <Stack.Item grow basis={0}>
              <Button
                fluid
                icon="arrow-up"
                disabled={is_creator}
                selected={has_liked}
                textAlign="center"
                fontSize="16px"
                lineHeight="24px"
                onClick={() => act('like')}
              >
                {` ${num_likes}`}
              </Button>
            </Stack.Item>
            <Stack.Item grow basis={0}>
              <Button
                fluid
                icon="circle"
                disabled={is_creator}
                selected={!has_disliked && !has_liked}
                textAlign="center"
                fontSize="16px"
                lineHeight="24px"
                onClick={() => act('neutral')}
              />
            </Stack.Item>
            <Stack.Item grow basis={0}>
              <Button
                fluid
                icon="arrow-down"
                disabled={is_creator}
                selected={has_disliked}
                textAlign="center"
                fontSize="16px"
                lineHeight="24px"
                onClick={() => act('dislike')}
              >
                {` ${num_dislikes}`}
              </Button>
            </Stack.Item>
          </Stack>
        </Section>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Created On">{realdate}</LabeledList.Item>
          </LabeledList>
        </Section>
        {!!admin_mode && (
          <Section
            title="Admin Panel"
            buttons={
              <Button icon="times" color="bad" onClick={() => act('delete')}>
                Delete
              </Button>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Creator Ckey">
                {creator_key}
              </LabeledList.Item>
              <LabeledList.Item label="Creator Character Name">
                {creator_name}
              </LabeledList.Item>
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
