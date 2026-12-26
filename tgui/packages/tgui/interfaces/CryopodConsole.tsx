import {
  Button,
  Collapsible,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type FrozenCrewMember = {
  name: string;
  job: string;
};

type CryopodConsoleData = {
  account_name?: string;
  allow_items: BooleanLike;
  frozen_crew?: FrozenCrewMember[];
  frozen_items?: string[];
};

export const CryopodConsole = () => {
  const { data } = useBackend<CryopodConsoleData>();
  const { account_name, allow_items } = data;
  const welcomeTitle = `Hello, ${account_name || '[REDACTED]'}!`;

  return (
    <Window title="Cryopod Console" width={400} height={480}>
      <Window.Content scrollable>
        <Stack vertical>
          <Stack.Item>
            <Section title={welcomeTitle}>
              This automated cryogenic freezing unit will safely store your
              corporeal form until your next assignment.
            </Section>
          </Stack.Item>
          <Stack.Item>
            <CrewList />
          </Stack.Item>
          {!!allow_items && (
            <Stack.Item>
              <ItemList />
            </Stack.Item>
          )}
        </Stack>
      </Window.Content>
    </Window>
  );
};

const CrewList = () => {
  const { data } = useBackend<CryopodConsoleData>();
  const { frozen_crew = [] } = data;

  return (
    <Collapsible title="Stored Crew">
      {frozen_crew.length === 0 ? (
        <NoticeBox>No stored crew!</NoticeBox>
      ) : (
        <Section height={10} fill scrollable>
          <LabeledList>
            {frozen_crew.map((person, index) => (
              <LabeledList.Item
                key={`${person.name}-${person.job}-${index}`}
                label={person.name}
              >
                {person.job}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      )}
    </Collapsible>
  );
};

const replaceItemName = (item: string) => {
  let itemName = String(item);
  if (itemName.startsWith('the ')) {
    itemName = itemName.slice(4);
  }
  return itemName.replace(/^\w/, (c) => c.toUpperCase());
};

const ItemList = () => {
  const { act, data } = useBackend<CryopodConsoleData>();
  const { frozen_items = [] } = data;

  return (
    <Collapsible title="Stored Items">
      {frozen_items.length === 0 ? (
        <NoticeBox>No stored items!</NoticeBox>
      ) : (
        <>
          <Section height={12} fill scrollable>
            <LabeledList>
              {frozen_items.map((item, index) => (
                <LabeledList.Item
                  key={`${item}-${index}`}
                  label={replaceItemName(item)}
                  buttons={
                    <Button
                      icon="arrow-down"
                      mr={1}
                      onClick={() => act('one_item', { item: index + 1 })}
                    >
                      Drop
                    </Button>
                  }
                />
              ))}
            </LabeledList>
          </Section>
          <Button color="red" onClick={() => act('all_items')}>
            Drop All Items
          </Button>
        </>
      )}
    </Collapsible>
  );
};
