import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { PortableBasicInfo } from './common/PortableAtmos';

type PortablePumpData = {
  on: BooleanLike;
  direction: BooleanLike;
  connected: BooleanLike;
  pressure?: number;
  target_pressure?: number;
  default_pressure?: number;
  min_pressure?: number;
  max_pressure?: number;
  holding?: {
    name: string;
    pressure: number;
  } | null;
};

export const PortablePump = () => {
  const { act, data } = useBackend<PortablePumpData>();
  const {
    direction,
    target_pressure = 0,
    default_pressure = 0,
    min_pressure = 0,
    max_pressure = 0,
  } = data;

  return (
    <Window width={300} height={315}>
      <Window.Content>
        <PortableBasicInfo />
        <Section
          title="Pump"
          buttons={
            <Button
              icon={direction ? 'sign-in-alt' : 'sign-out-alt'}
              selected={direction}
              onClick={() => act('direction')}
            >
              {direction ? 'In' : 'Out'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Output">
              <NumberInput
                value={target_pressure}
                unit="kPa"
                width="75px"
                minValue={min_pressure}
                maxValue={max_pressure}
                step={10}
                onChange={(value) =>
                  act('pressure', {
                    pressure: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Presets">
              <Button
                icon="minus"
                disabled={target_pressure === min_pressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'min',
                  })
                }
              />
              <Button
                icon="sync"
                disabled={target_pressure === default_pressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'reset',
                  })
                }
              />
              <Button
                icon="plus"
                disabled={target_pressure === max_pressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'max',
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
