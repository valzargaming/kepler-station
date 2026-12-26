import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { getGasLabel } from '../constants';
import { Window } from '../layouts';

type FilterType = {
  id?: string;
  name: string;
  path?: string;
  selected: BooleanLike;
};

type AtmosFilterData = {
  on: BooleanLike;
  rate?: number;
  max_rate?: number;
  filter_types?: FilterType[];
};

export const AtmosFilter = () => {
  const { act, data } = useBackend<AtmosFilterData>();
  const filterTypes = data.filter_types || [];
  const rate = Number(data.rate ?? 0);
  const maxRate = Number(data.max_rate ?? 0);

  return (
    <Window width={390} height={221}>
      <Window.Content scrollable>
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
            <LabeledList.Item label="Transfer Rate">
              <NumberInput
                animated
                tickWhileDragging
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
            <LabeledList.Item label="Filter">
              {filterTypes.map((filter) => (
                <Button
                  key={filter.id ?? filter.name}
                  selected={filter.selected}
                  onClick={() =>
                    act('filter', {
                      mode: filter.id ?? '',
                    })
                  }
                >
                  {getGasLabel(filter.id ?? '', filter.name)}
                </Button>
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
