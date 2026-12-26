import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosTempGateData = {
  on: BooleanLike;
  temperature?: number;
  min_temperature?: number;
  max_temperature?: number;
};

export const AtmosTempGate = () => {
  const { act, data } = useBackend<AtmosTempGateData>();
  const temperature = Number(data.temperature ?? 0);
  const minTemperature = Number(data.min_temperature ?? 0);
  const maxTemperature = Number(data.max_temperature ?? 0);

  return (
    <Window width={335} height={115}>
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
            <LabeledList.Item label="Heat settings">
              <NumberInput
                animated
                value={temperature}
                unit="K"
                width="75px"
                minValue={minTemperature}
                maxValue={maxTemperature}
                step={1}
                onChange={(value) =>
                  act('temperature', {
                    temperature: value,
                  })
                }
              />
              <Button
                ml={1}
                icon="plus"
                disabled={temperature === maxTemperature}
                onClick={() =>
                  act('temperature', {
                    temperature: 'max',
                  })
                }
              >
                Max
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
