import { Button, NumberInput, Section, Stack } from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SignalerData = {
  code?: number;
  frequency?: number;
  minFrequency?: number;
  maxFrequency?: number;
};

export const Signaler = () => {
  const { act, data } = useBackend<SignalerData>();
  const {
    code = 30,
    frequency = 1457,
    minFrequency = 1201,
    maxFrequency = 1599,
  } = data;

  return (
    <Window width={280} height={132}>
      <Window.Content>
        <Section>
          <Stack vertical>
            <Stack.Item>
              <Stack align="center">
                <Stack.Item width="75px" color="label">
                  Frequency:
                </Stack.Item>
                <Stack.Item grow>
                  <NumberInput
                    animated
                    tickWhileDragging
                    unit="kHz"
                    step={0.2}
                    stepPixelSize={6}
                    minValue={minFrequency / 10}
                    maxValue={maxFrequency / 10}
                    value={frequency / 10}
                    format={(value) => toFixed(value, 1)}
                    width="80px"
                    onChange={(value) =>
                      act('freq', {
                        freq: value,
                      })
                    }
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="sync"
                    onClick={() =>
                      act('reset', {
                        reset: 'freq',
                      })
                    }
                  >
                    Reset
                  </Button>
                </Stack.Item>
              </Stack>
            </Stack.Item>
            <Stack.Item>
              <Stack align="center">
                <Stack.Item width="75px" color="label">
                  Code:
                </Stack.Item>
                <Stack.Item grow>
                  <NumberInput
                    animated
                    tickWhileDragging
                    step={1}
                    stepPixelSize={6}
                    minValue={1}
                    maxValue={100}
                    value={code}
                    width="80px"
                    onChange={(value) =>
                      act('code', {
                        code: value,
                      })
                    }
                  />
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="sync"
                    onClick={() =>
                      act('reset', {
                        reset: 'code',
                      })
                    }
                  >
                    Reset
                  </Button>
                </Stack.Item>
              </Stack>
            </Stack.Item>
            <Stack.Item>
              <Button
                fluid
                icon="arrow-up"
                textAlign="center"
                onClick={() => act('signal')}
              >
                Send Signal
              </Button>
            </Stack.Item>
          </Stack>
        </Section>
      </Window.Content>
    </Window>
  );
};
