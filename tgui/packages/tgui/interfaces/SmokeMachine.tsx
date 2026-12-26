import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type TankChemical = {
  name: string;
  volume: number;
};

type SmokeMachineData = {
  TankContents?: TankChemical[];
  isTankLoaded?: BooleanLike;
  TankCurrentVolume?: number | null;
  TankMaxVolume?: number;
  active?: BooleanLike;
  setting?: number;
  screen?: string;
  maxSetting?: number;
};

export const SmokeMachine = () => {
  const { act, data } = useBackend<SmokeMachineData>();
  const {
    TankContents = [],
    TankCurrentVolume,
    TankMaxVolume = 1,
    active,
    setting = 1,
    maxSetting = 0,
  } = data;

  const currentVolume = TankCurrentVolume || 0;
  const maxVolume = TankMaxVolume || 1;

  return (
    <Window width={350} height={350}>
      <Window.Content scrollable>
        <Section
          title="Dispersal Tank"
          buttons={
            <Button
              icon={active ? 'power-off' : 'times'}
              selected={active}
              onClick={() => act('power')}
            >
              {active ? 'On' : 'Off'}
            </Button>
          }
        >
          <ProgressBar
            value={currentVolume / maxVolume}
            ranges={{
              bad: [-Infinity, 0.3],
            }}
          >
            <AnimatedNumber initial={0} value={currentVolume} />
            {` / ${TankMaxVolume}`}
          </ProgressBar>
          <Box mt={1}>
            <LabeledList>
              <LabeledList.Item label="Range">
                {[1, 2, 3, 4, 5].map((amount) => (
                  <Button
                    key={amount}
                    selected={setting === amount}
                    icon="plus"
                    disabled={maxSetting < amount}
                    onClick={() => act('setting', { amount })}
                  >
                    {amount * 3}
                  </Button>
                ))}
              </LabeledList.Item>
            </LabeledList>
          </Box>
        </Section>
        <Section
          title="Contents"
          buttons={
            <Button icon="trash" onClick={() => act('purge')}>
              Purge
            </Button>
          }
        >
          {TankContents.map((chemical) => (
            <Box key={chemical.name} color="label">
              <AnimatedNumber initial={0} value={chemical.volume} /> units of{' '}
              {chemical.name}
            </Box>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
