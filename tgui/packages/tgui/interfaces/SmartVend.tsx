import { Button, NoticeBox, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SmartVendItem = {
  name: string;
  type?: string;
  amount: number;
};

type SmartVendData = {
  contents?: Record<string, SmartVendItem> | never[];
  name?: string;
  isdryer?: BooleanLike;
  drying?: BooleanLike;
  verb?: string;
};

export const SmartVend = () => {
  const { act, data } = useBackend<SmartVendData>();
  const { name = 'machine', isdryer, drying, verb } = data;
  const contents: [string, SmartVendItem][] =
    data.contents && !Array.isArray(data.contents)
      ? Object.entries(data.contents)
      : [];

  return (
    <Window width={440} height={550}>
      <Window.Content scrollable>
        <Section
          title="Storage"
          buttons={
            !!isdryer && (
              <Button
                icon={drying ? 'stop' : 'tint'}
                onClick={() => act('Dry')}
              >
                {drying ? 'Stop drying' : 'Dry'}
              </Button>
            )
          }
        >
          {contents.length === 0 ? (
            <NoticeBox>Unfortunately, this {name} is empty.</NoticeBox>
          ) : (
            <Table>
              <Table.Row header>
                <Table.Cell>Item</Table.Cell>
                <Table.Cell collapsing />
                <Table.Cell collapsing textAlign="center">
                  {verb || 'Dispense'}
                </Table.Cell>
              </Table.Row>
              {contents.map(([key, value]) => (
                <Table.Row key={key}>
                  <Table.Cell>{value.name}</Table.Cell>
                  <Table.Cell collapsing textAlign="right">
                    {value.amount}
                  </Table.Cell>
                  <Table.Cell collapsing>
                    <Button
                      disabled={value.amount < 1}
                      onClick={() =>
                        act('Release', {
                          name: value.name,
                          amount: 1,
                        })
                      }
                    >
                      One
                    </Button>
                    <Button
                      disabled={value.amount <= 1}
                      onClick={() =>
                        act('Release', {
                          name: value.name,
                        })
                      }
                    >
                      Many
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
