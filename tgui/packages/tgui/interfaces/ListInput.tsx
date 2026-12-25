import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ListInputData = {
  title: string;
  message: string;
  buttons: string[];
  timeout?: number;
};

export const ListInput = () => {
  const { act, data } = useBackend<ListInputData>();
  const { title = 'Select', message = '', buttons = [], timeout } = data;
  const [query, setQuery] = useState('');
  const filtered = query.trim()
    ? buttons.filter((b) => b.toLowerCase().includes(query.trim().toLowerCase()))
    : buttons;

  return (
    <Window title={title} width={360} height={380}>
      <Window.Content>
        <Stack vertical fill>
          {message && (
            <Stack.Item>
              <Box>{message}</Box>
            </Stack.Item>
          )}
          {typeof timeout === 'number' && (
            <Stack.Item>
              <ProgressBar value={timeout} color="average" />
            </Stack.Item>
          )}
          <Stack.Item>
            <Input
              fluid
              autoFocus
              placeholder="Filter options..."
              value={query}
              onChange={(value) => setQuery(value)}
            />
          </Stack.Item>
          <Stack.Item grow>
            <Section fill scrollable>
              <Stack vertical>
                {filtered.map((button) => (
                  <Stack.Item key={button}>
                    <Button
                      fluid
                      onClick={() => act('choose', { choice: button })}
                    >
                      {button}
                    </Button>
                  </Stack.Item>
                ))}
              </Stack>
            </Section>
          </Stack.Item>
          <Stack.Item>
            <Button
              fluid
              textAlign="center"
              color="bad"
              onClick={() => act('cancel')}
            >
              Cancel
            </Button>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
