import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosTempPumpData = {
  on: BooleanLike;
  rate?: number;
  max_heat_transfer_rate?: number;
};

export const AtmosTempPump = () => {
  const { act, data } = useBackend<AtmosTempPumpData>();
  const rate = Number(data.rate ?? 0);
  const maxRate = Number(data.max_heat_transfer_rate ?? 0);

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
            <LabeledList.Item label="Heat transfer rate">
              <NumberInput
                animated
                value={rate}
                unit="%"
                width="75px"
                minValue={0}
                maxValue={maxRate}
                step={1}
                onChange={(value) =>
                  act('rate', {
                    rate: value,
                  })
                }
              />
              <Button
                ml={1}
                icon="plus"
                disabled={rate === maxRate}
                onClick={() =>
                  act('rate', {
                    rate: 'max',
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
