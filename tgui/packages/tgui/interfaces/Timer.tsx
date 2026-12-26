import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TimerData = {
  minutes?: number;
  seconds?: number;
  timing?: BooleanLike;
  loop?: BooleanLike;
};

export const Timer = () => {
  const { act, data } = useBackend<TimerData>();
  const { minutes = 0, seconds = 0, timing, loop } = data;

  return (
    <Window width={275} height={115}>
      <Window.Content>
        <Section
          title="Timing Unit"
          buttons={
            <>
              <Button icon="sync" selected={loop} onClick={() => act('repeat')}>
                {loop ? 'Repeating' : 'Repeat'}
              </Button>
              <Button
                icon="clock-o"
                selected={timing}
                onClick={() => act('time')}
              >
                {timing ? 'Stop' : 'Start'}
              </Button>
            </>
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
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}{' '}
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
      </Window.Content>
    </Window>
  );
};
