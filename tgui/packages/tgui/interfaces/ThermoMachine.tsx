import {
  AnimatedNumber,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ThermoMachineData = {
  on: BooleanLike;
  cooling: BooleanLike;
  min?: number;
  max?: number;
  target?: number;
  initial?: number;
  temperature?: number;
  pressure?: number;
};

export const ThermoMachine = () => {
  const { act, data } = useBackend<ThermoMachineData>();
  const temperature = data.temperature ?? 0;
  const pressure = data.pressure ?? 0;
  const target = data.target ?? 0;
  const min = data.min ?? 0;
  const max = data.max ?? 0;
  const initial = data.initial ?? 0;

  return (
    <Window width={300} height={250}>
      <Window.Content>
        <Section title="Status">
          <LabeledList>
            <LabeledList.Item label="Temperature">
              <AnimatedNumber
                value={temperature}
                format={(value) => toFixed(value, 2)}
              />
              {' K'}
            </LabeledList.Item>
            <LabeledList.Item label="Pressure">
              <AnimatedNumber
                value={pressure}
                format={(value) => toFixed(value, 2)}
              />
              {' kPa'}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Controls"
          buttons={
            <Button
              icon={data.on ? 'power-off' : 'times'}
              selected={data.on}
              onClick={() => act('power')}
            >
              {data.on ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Setting">
              <Button
                icon={data.cooling ? 'snowflake' : 'fire'}
                selected={data.cooling}
                onClick={() => act('cooling')}
              >
                {data.cooling ? 'Cooling' : 'Heating'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Target Temperature">
              <NumberInput
                animated
                tickWhileDragging
                value={Math.round(target)}
                unit="K"
                width="62px"
                minValue={Math.round(min)}
                maxValue={Math.round(max)}
                step={5}
                stepPixelSize={3}
                onChange={(value) =>
                  act('target', {
                    target: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="fast-backward"
                disabled={target === min}
                tooltip="Minimum temperature"
                onClick={() =>
                  act('target', {
                    target: min,
                  })
                }
              />
              <Button
                icon="sync"
                disabled={target === initial}
                tooltip="Room Temperature"
                onClick={() =>
                  act('target', {
                    target: initial,
                  })
                }
              />
              <Button
                icon="fast-forward"
                disabled={target === max}
                tooltip="Maximum Temperature"
                onClick={() =>
                  act('target', {
                    target: max,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
