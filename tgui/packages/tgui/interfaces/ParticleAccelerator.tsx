import { Box, Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ParticleAcceleratorData = {
  assembled: BooleanLike;
  power: BooleanLike;
  strength?: number;
};

export const ParticleAccelerator = () => {
  const { act, data } = useBackend<ParticleAcceleratorData>();
  const { assembled, power } = data;
  const strength = data.strength ?? 0;

  return (
    <Window width={350} height={185}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item
              label="Status"
              buttons={
                <Button icon="sync" onClick={() => act('scan')}>
                  Run Scan
                </Button>
              }
            >
              <Box color={assembled ? 'good' : 'bad'}>
                {assembled
                  ? 'Ready - All parts in place'
                  : 'Unable to detect all parts'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Particle Accelerator Controls">
          <LabeledList>
            <LabeledList.Item label="Power">
              <Button
                icon={power ? 'power-off' : 'times'}
                selected={power}
                disabled={!assembled}
                onClick={() => act('power')}
              >
                {power ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Particle Strength">
              <Button
                icon="backward"
                disabled={!assembled}
                onClick={() => act('remove_strength')}
              />{' '}
              {String(strength).padStart(1, '0')}{' '}
              <Button
                icon="forward"
                disabled={!assembled}
                onClick={() => act('add_strength')}
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
