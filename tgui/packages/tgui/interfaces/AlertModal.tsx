import { Box, Button, ProgressBar, Section, Stack } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AlertModalData = {
  title: string;
  message: string;
  buttons: string[];
  timeout?: number;
};

export const AlertModal = () => {
  const { act, data } = useBackend<AlertModalData>();
  const { title = 'Alert', message = '', buttons = [], timeout } = data;

  return (
    <Window title={title} width={360} height={190}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item grow>
            <Section fill scrollable>
              <Box style={{ whiteSpace: 'pre-wrap' }}>{message}</Box>
            </Section>
          </Stack.Item>
          {typeof timeout === 'number' && (
            <Stack.Item>
              <ProgressBar value={timeout} color="average" />
            </Stack.Item>
          )}
          <Stack.Item>
            <Stack justify="center" wrap>
              {buttons.map((button) => (
                <Stack.Item key={button}>
                  <Button
                    minWidth="80px"
                    textAlign="center"
                    onClick={() => act('choose', { choice: button })}
                  >
                    {button}
                  </Button>
                </Stack.Item>
              ))}
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
