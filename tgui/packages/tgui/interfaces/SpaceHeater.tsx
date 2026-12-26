import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SpaceHeaterData = {
  open: BooleanLike;
  on: BooleanLike;
  mode?: string;
  hasPowercell: BooleanLike;
  powerLevel?: number;
  targetTemp?: number;
  minTemp?: number;
  maxTemp?: number;
  currentTemp?: number | string;
};

const MODE_LABELS: Record<string, string> = {
  auto: 'Auto',
  heat: 'Heat',
  cool: 'Cool',
};

export const SpaceHeater = () => {
  const { act, data } = useBackend<SpaceHeaterData>();
  const { open, on, mode = 'auto', hasPowercell, currentTemp } = data;
  const powerLevel = data.powerLevel ?? 0;
  const targetTemp = data.targetTemp ?? 0;
  const minTemp = data.minTemp ?? 0;
  const maxTemp = data.maxTemp ?? 100;

  const hasNumericTemp = typeof currentTemp === 'number';
  const tempDiff = hasNumericTemp ? Math.abs(targetTemp - currentTemp) : 0;
  const tempColor = !hasNumericTemp
    ? 'bad'
    : tempDiff > 50
      ? 'bad'
      : tempDiff > 20
        ? 'average'
        : 'good';

  return (
    <Window width={400} height={305}>
      <Window.Content>
        <Section
          title="Power"
          buttons={
            <>
              <Button
                icon="eject"
                disabled={!hasPowercell || !open}
                onClick={() => act('eject')}
              >
                Eject Cell
              </Button>
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                disabled={!hasPowercell}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            </>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Cell"
              color={!hasPowercell ? 'bad' : undefined}
            >
              {hasPowercell ? (
                <ProgressBar
                  value={powerLevel / 100}
                  ranges={{
                    good: [0.6, Infinity],
                    average: [0.3, 0.6],
                    bad: [-Infinity, 0.3],
                  }}
                >
                  {`${powerLevel}%`}
                </ProgressBar>
              ) : (
                'None'
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Thermostat">
          <LabeledList>
            <LabeledList.Item label="Current Temperature">
              <Box fontSize="18px" color={tempColor}>
                {hasNumericTemp ? `${currentTemp}°C` : (currentTemp ?? 'N/A')}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Target Temperature">
              {open ? (
                <NumberInput
                  animated
                  tickWhileDragging
                  value={Number(targetTemp)}
                  width="65px"
                  unit="°C"
                  minValue={minTemp}
                  maxValue={maxTemp}
                  onChange={(value) =>
                    act('target', {
                      target: value,
                    })
                  }
                />
              ) : (
                `${targetTemp}°C`
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Mode">
              {open ? (
                <>
                  <Button
                    icon="thermometer-half"
                    selected={mode === 'auto'}
                    onClick={() =>
                      act('mode', {
                        mode: 'auto',
                      })
                    }
                  >
                    Auto
                  </Button>
                  <Button
                    icon="fire-alt"
                    selected={mode === 'heat'}
                    onClick={() =>
                      act('mode', {
                        mode: 'heat',
                      })
                    }
                  >
                    Heat
                  </Button>
                  <Button
                    icon="fan"
                    selected={mode === 'cool'}
                    onClick={() =>
                      act('mode', {
                        mode: 'cool',
                      })
                    }
                  >
                    Cool
                  </Button>
                </>
              ) : (
                MODE_LABELS[mode] || 'Auto'
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
