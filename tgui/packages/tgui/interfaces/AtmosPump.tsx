import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosPumpData = {
  on: BooleanLike;
  rate?: number;
  max_rate?: number;
  pressure?: number;
  max_pressure?: number;
};

export const AtmosPump = () => {
  const { act, data } = useBackend<AtmosPumpData>();
  const rate = Number(data.rate ?? 0);
  const maxRate = Number(data.max_rate ?? 0);
  const pressure = Number(data.pressure ?? 0);
  const maxPressure = Number(data.max_pressure ?? 0);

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
            {maxRate ? (
              <LabeledList.Item label="Transfer Rate">
                <NumberInput
                  animated
                  value={rate}
                  width="63px"
                  unit="L/s"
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
            ) : (
              <LabeledList.Item label="Output Pressure">
                <NumberInput
                  animated
                  value={pressure}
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
                  disabled={pressure === maxPressure}
                  onClick={() =>
                    act('pressure', {
                      pressure: 'max',
                    })
                  }
                >
                  Max
                </Button>
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
