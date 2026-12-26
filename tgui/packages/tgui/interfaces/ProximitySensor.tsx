import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ProximitySensorData = {
  minutes?: number;
  seconds?: number;
  timing?: BooleanLike;
  scanning?: BooleanLike;
  sensitivity?: number;
};

export const ProximitySensor = () => {
  const { act, data } = useBackend<ProximitySensorData>();
  const { minutes = 0, seconds = 0, timing, scanning, sensitivity = 1 } = data;

  return (
    <Window width={250} height={185}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Status">
              <Button
                icon={scanning ? 'lock' : 'unlock'}
                selected={scanning}
                onClick={() => act('scanning')}
              >
                {scanning ? 'Armed' : 'Not Armed'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Detection Range">
              <Button
                icon="backward"
                disabled={scanning}
                onClick={() => act('sense', { range: -1 })}
              />{' '}
              {String(sensitivity)}{' '}
              <Button
                icon="forward"
                disabled={scanning}
                onClick={() => act('sense', { range: 1 })}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Auto Arm"
          buttons={
            <Button
              icon="clock-o"
              selected={timing}
              disabled={scanning}
              onClick={() => act('time')}
            >
              {timing ? 'Stop' : 'Start'}
            </Button>
          }
        >
          <Button
            icon="fast-backward"
            disabled={Boolean(scanning || timing)}
            onClick={() => act('input', { adjust: -30 })}
          />
          <Button
            icon="backward"
            disabled={Boolean(scanning || timing)}
            onClick={() => act('input', { adjust: -1 })}
          />{' '}
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}{' '}
          <Button
            icon="forward"
            disabled={Boolean(scanning || timing)}
            onClick={() => act('input', { adjust: 1 })}
          />
          <Button
            icon="fast-forward"
            disabled={Boolean(scanning || timing)}
            onClick={() => act('input', { adjust: 30 })}
          />
        </Section>
      </Window.Content>
    </Window>
  );
};
