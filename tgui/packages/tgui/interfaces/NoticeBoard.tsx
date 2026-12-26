import { Box, Button, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type NoticeItem = {
  name: string;
  ref: string;
};

type NoticeBoardData = {
  allowed?: BooleanLike;
  items?: NoticeItem[];
};

export const NoticeBoard = () => {
  const { act, data } = useBackend<NoticeBoardData>();
  const { allowed } = data;
  const items = Array.isArray(data.items) ? data.items : [];

  return (
    <Window width={425} height={176}>
      <Window.Content backgroundColor="#704D25">
        {items.length === 0 ? (
          <Section>
            <Box color="white" textAlign="center">
              The notice board is empty!
            </Box>
          </Section>
        ) : (
          items.map((item) => (
            <Stack
              key={item.ref}
              align="center"
              color="black"
              backgroundColor="white"
              style={{ padding: '2px 2px 0 2px' }}
              mb={0.5}
            >
              <Stack.Item grow>
                <Box textAlign="center">{item.name}</Box>
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="search"
                  onClick={() => act('examine', { ref: item.ref })}
                />
                <Button
                  icon="eject"
                  disabled={!allowed}
                  onClick={() => act('remove', { ref: item.ref })}
                />
              </Stack.Item>
            </Stack>
          ))
        )}
      </Window.Content>
    </Window>
  );
};
