import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosMixerData = {
  on: BooleanLike;
  set_pressure?: number;
  max_pressure?: number;
  node1_concentration?: number;
  node2_concentration?: number;
};

export const AtmosMixer = () => {
  const { act, data } = useBackend<AtmosMixerData>();
  const setPressure = Number(data.set_pressure ?? 0);
  const maxPressure = Number(data.max_pressure ?? 0);
  const node1Concentration = Number(data.node1_concentration ?? 0);
  const node2Concentration = Number(data.node2_concentration ?? 0);

  return (
    <Window width={370} height={165}>
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Power">
              <Button
                icon={data.on ? 'power-off' : 'times'}
                selected={data.on}
                onClick={() => act('power')}
              >
                {data.on ? 'On' : 'Off'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Output Pressure">
              <NumberInput
                animated
                value={setPressure}
                unit="kPa"
                width="75px"
                minValue={0}
                maxValue={maxPressure}
                step={10}
                onChange={(value) =>
                  act('pressure', {
                    pressure: value,
                  })
                }
              />
              <Button
                ml={1}
                icon="plus"
                disabled={setPressure === maxPressure}
                onClick={() =>
                  act('pressure', {
                    pressure: 'max',
                  })
                }
              >
                Max
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Node 1">
              <NumberInput
                animated
                tickWhileDragging
                value={node1Concentration}
                unit="%"
                width="60px"
                minValue={0}
                maxValue={100}
                step={1}
                stepPixelSize={2}
                onChange={(value) =>
                  act('node1', {
                    concentration: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Node 2">
              <NumberInput
                animated
                tickWhileDragging
                value={node2Concentration}
                unit="%"
                width="60px"
                minValue={0}
                maxValue={100}
                step={1}
                stepPixelSize={2}
                onChange={(value) =>
                  act('node2', {
                    concentration: value,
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
