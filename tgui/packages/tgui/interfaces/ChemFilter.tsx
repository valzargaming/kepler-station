import { useState } from 'react';
import { Button, Input, Section, Stack } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChemFilterData = {
  left?: string[];
  right?: string[];
};

type ChemFilterPaneProps = {
  title: string;
  list: string[];
  reagentName: string;
  onReagentInput: (value: string) => void;
};

export const ChemFilterPane = (props: ChemFilterPaneProps) => {
  const { act } = useBackend<ChemFilterData>();
  const { title, list, reagentName, onReagentInput } = props;
  const titleKey = title.toLowerCase();

  return (
    <Section
      title={title}
      minHeight="240px"
      buttons={
        <>
          <Input
            placeholder="Reagent"
            width="140px"
            value={reagentName}
            onChange={(value) => onReagentInput(value)}
            onEnter={(value) =>
              act('add', {
                which: titleKey,
                name: value,
              })
            }
          />
          <Button
            ml={1}
            icon="plus"
            onClick={() =>
              act('add', {
                which: titleKey,
                name: reagentName,
              })
            }
          />
        </>
      }
    >
      {list.map((filter) => (
        <Button
          key={filter}
          fluid
          icon="minus"
          onClick={() =>
            act('remove', {
              which: titleKey,
              reagent: filter,
            })
          }
        >
          {filter}
        </Button>
      ))}
    </Section>
  );
};

export const ChemFilter = () => {
  const { data } = useBackend<ChemFilterData>();
  const { left = [], right = [] } = data;
  const [leftName, setLeftName] = useState('');
  const [rightName, setRightName] = useState('');

  return (
    <Window width={500} height={300}>
      <Window.Content scrollable>
        <Stack>
          <Stack.Item grow>
            <ChemFilterPane
              title="Left"
              list={left}
              reagentName={leftName}
              onReagentInput={(value) => setLeftName(value)}
            />
          </Stack.Item>
          <Stack.Item grow>
            <ChemFilterPane
              title="Right"
              list={right}
              reagentName={rightName}
              onReagentInput={(value) => setRightName(value)}
            />
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
