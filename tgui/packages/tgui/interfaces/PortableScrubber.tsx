import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { getGasLabel } from '../constants';
import { Window } from '../layouts';
import { PortableBasicInfo } from './common/PortableAtmos';

type ScrubberFilter = {
  gas_id: string;
  gas_name: string;
  enabled: BooleanLike;
};

type PortableScrubberData = {
  on: BooleanLike;
  connected: BooleanLike;
  pressure?: number;
  id_tag?: number;
  filter_types?: ScrubberFilter[];
  holding?: {
    name: string;
    pressure: number;
  } | null;
};

export const PortableScrubber = () => {
  const { act, data } = useBackend<PortableScrubberData>();
  const filterTypes = data.filter_types || [];

  return (
    <Window width={320} height={376}>
      <Window.Content scrollable>
        <PortableBasicInfo />
        <Section title="Filters">
          {filterTypes.map((filter) => (
            <Button
              key={filter.gas_id}
              icon={filter.enabled ? 'check-square-o' : 'square-o'}
              tooltip={filter.gas_name}
              selected={filter.enabled}
              onClick={() =>
                act('toggle_filter', {
                  val: filter.gas_id,
                })
              }
            >
              {getGasLabel(filter.gas_id, filter.gas_name)}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
