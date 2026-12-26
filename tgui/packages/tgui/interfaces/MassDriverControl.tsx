import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MassDriverControlData = {
  connected?: BooleanLike;
  minutes?: number;
  seconds?: number;
  timing?: BooleanLike;
  power?: number;
  poddoor?: BooleanLike;
};

export const MassDriverControl = () => {
  const { act, data } = useBackend<MassDriverControlData>();
  const {
    connected,
    minutes = 0,
    seconds = 0,
    timing,
    power = 0.25,
    poddoor,
  } = data;

  return (
    <Window width={300} height={connected ? 215 : 107}>
      <Window.Content>
        {!!connected && (
          <Section
            title="Auto Launch"
            buttons={
              <Button
                icon="clock-o"
                selected={timing}
                onClick={() => act('time')}
              >
                {timing ? 'Stop' : 'Start'}
              </Button>
            }
          >
            <Button
              icon="fast-backward"
              disabled={timing}
              onClick={() => act('input', { adjust: -30 })}
            />
            <Button
              icon="backward"
              disabled={timing}
              onClick={() => act('input', { adjust: -1 })}
            />{' '}
            {String(minutes).padStart(2, '0')}:
            {String(seconds).padStart(2, '0')}{' '}
            <Button
              icon="forward"
              disabled={timing}
              onClick={() => act('input', { adjust: 1 })}
            />
            <Button
              icon="fast-forward"
              disabled={timing}
              onClick={() => act('input', { adjust: 30 })}
            />
          </Section>
        )}
        <Section
          title="Controls"
          buttons={
            <Button
              icon="toggle-on"
              disabled={Boolean(timing) || !poddoor}
              onClick={() => act('door')}
            >
              Toggle Outer Door
            </Button>
          }
        >
          {connected ? (
            <>
              <LabeledList>
                <LabeledList.Item
                  label="Power Level"
                  buttons={
                    <Button
                      icon="bomb"
                      disabled={timing}
                      onClick={() => act('driver_test')}
                    >
                      Test Fire
                    </Button>
                  }
                >
                  <NumberInput
                    value={power}
                    width="40px"
                    step={0.25}
                    minValue={0.25}
                    maxValue={16}
                    onChange={(value) =>
                      act('set_power', {
                        power: value,
                      })
                    }
                  />
                </LabeledList.Item>
              </LabeledList>
              <Button
                fluid
                disabled={timing}
                mt={1.5}
                icon="arrow-up"
                textAlign="center"
                onClick={() => act('launch')}
              >
                Launch
              </Button>
            </>
          ) : (
            <Box color="bad">No connected mass driver</Box>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
