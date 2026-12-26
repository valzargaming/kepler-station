import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type BeakerReagent = {
  name: string;
  volume: number;
};

type ChemHeaterData = {
  targetTemp: number;
  isActive: BooleanLike;
  isBeakerLoaded: BooleanLike;
  currentTemp?: number | null;
  beakerCurrentVolume?: number | null;
  beakerMaxVolume?: number | null;
  beakerContents?: BeakerReagent[];
};

export const ChemHeater = () => {
  const { act, data } = useBackend<ChemHeaterData>();
  const {
    targetTemp = 300,
    isActive,
    isBeakerLoaded,
    currentTemp,
    beakerCurrentVolume,
    beakerMaxVolume,
    beakerContents = [],
  } = data;

  return (
    <Window width={275} height={320}>
      <Window.Content scrollable>
        <Section
          title="Thermostat"
          buttons={
            <Button
              icon={isActive ? 'power-off' : 'times'}
              selected={isActive}
              onClick={() => act('power')}
            >
              {isActive ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Target">
              <NumberInput
                tickWhileDragging
                width="65px"
                unit="K"
                step={10}
                stepPixelSize={3}
                value={Math.round(targetTemp)}
                minValue={0}
                maxValue={1000}
                onChange={(value) =>
                  act('temperature', {
                    target: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Reading">
              <Box width="60px" textAlign="right">
                {(isBeakerLoaded && (
                  <AnimatedNumber
                    value={currentTemp ?? 0}
                    format={(value) => `${toFixed(value)} K`}
                  />
                )) ||
                  '—'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Beaker"
          buttons={
            !!isBeakerLoaded && (
              <>
                <Box inline color="label" mr={2}>
                  {beakerCurrentVolume ?? 0} / {beakerMaxVolume ?? 0} units
                </Box>
                <Button icon="eject" onClick={() => act('eject')}>
                  Eject
                </Button>
              </>
            )
          }
        >
          <Box>
            {(!isBeakerLoaded && <Box color="label">No beaker loaded.</Box>) ||
              (beakerContents.length === 0 && (
                <Box color="label">Beaker is empty.</Box>
              ))}
            {beakerContents.map((chemical) => (
              <Box key={chemical.name} color="label">
                {chemical.volume} units of {chemical.name}
              </Box>
            ))}
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};
