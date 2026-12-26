import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  LabeledList,
  NumberInput,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChemReactionChamberData = {
  emptying: BooleanLike;
  reagents?: Record<string, number> | never[];
};

export const ChemReactionChamber = () => {
  const { act, data } = useBackend<ChemReactionChamberData>();
  const [reagentName, setReagentName] = useState('');
  const [reagentQuantity, setReagentQuantity] = useState(1);
  const { emptying } = data;
  const reagents: Record<string, number> =
    data.reagents && !Array.isArray(data.reagents) ? data.reagents : {};

  return (
    <Window width={250} height={225}>
      <Window.Content scrollable>
        <Section
          title="Reagents"
          buttons={
            <Box inline bold color={emptying ? 'bad' : 'good'}>
              {emptying ? 'Emptying' : 'Filling'}
            </Box>
          }
        >
          <Stack mb={1}>
            <Stack.Item grow>
              <Input
                fluid
                value={reagentName}
                placeholder="Reagent Name"
                onChange={(value) => setReagentName(value)}
                onEnter={(value) =>
                  act('add', {
                    chem: value,
                    amount: reagentQuantity,
                  })
                }
              />
            </Stack.Item>
            <Stack.Item>
              <NumberInput
                tickWhileDragging
                value={reagentQuantity}
                minValue={1}
                maxValue={100}
                step={1}
                stepPixelSize={3}
                width="39px"
                onChange={(value) => setReagentQuantity(value)}
              />
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="plus"
                onClick={() =>
                  act('add', {
                    chem: reagentName,
                    amount: reagentQuantity,
                  })
                }
              />
            </Stack.Item>
          </Stack>
          <LabeledList>
            {Object.entries(reagents).map(([reagent, amount]) => (
              <LabeledList.Item
                key={reagent}
                label={reagent}
                buttons={
                  <Button
                    icon="minus"
                    color="bad"
                    onClick={() =>
                      act('remove', {
                        chem: reagent,
                      })
                    }
                  />
                }
              >
                {amount}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
