import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BrigTimerData = {
  seconds?: number;
  minutes?: number;
  timing?: BooleanLike;
  flash_charging?: BooleanLike;
};

export const BrigTimer = () => {
  const { act, data } = useBackend<BrigTimerData>();
  const { minutes = 0, seconds = 0, timing, flash_charging } = data;

  return (
    <Window width={300} height={138}>
      <Window.Content scrollable>
        <Section
          title="Cell Timer"
          buttons={
            <>
              <Button
                icon="clock-o"
                selected={timing}
                onClick={() => act(timing ? 'stop' : 'start')}
              >
                {timing ? 'Stop' : 'Start'}
              </Button>
              <Button
                icon="lightbulb-o"
                disabled={flash_charging}
                onClick={() => act('flash')}
              >
                {flash_charging ? 'Recharging' : 'Flash'}
              </Button>
            </>
          }
        >
          <Button
            icon="fast-backward"
            onClick={() => act('time', { adjust: -600 })}
          />
          <Button
            icon="backward"
            onClick={() => act('time', { adjust: -100 })}
          />{' '}
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}{' '}
          <Button icon="forward" onClick={() => act('time', { adjust: 100 })} />
          <Button
            icon="fast-forward"
            onClick={() => act('time', { adjust: 600 })}
          />
          <br />
          <Button
            icon="hourglass-start"
            onClick={() => act('preset', { preset: 'short' })}
          >
            Short
          </Button>
          <Button
            icon="hourglass-start"
            onClick={() => act('preset', { preset: 'medium' })}
          >
            Medium
          </Button>
          <Button
            icon="hourglass-start"
            onClick={() => act('preset', { preset: 'long' })}
          >
            Long
          </Button>
        </Section>
      </Window.Content>
    </Window>
  );
};
