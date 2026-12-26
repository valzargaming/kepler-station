import { Box, Button, LabeledList, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OreEntry = {
  ore: string;
  value: number;
};

type LaborClaimConsoleData = {
  can_go_home?: BooleanLike;
  emagged?: BooleanLike;
  id_points?: number;
  ores?: OreEntry[];
  status_info?: string;
  unclaimed_points?: number;
};

export const LaborClaimConsole = () => {
  const { act, data } = useBackend<LaborClaimConsoleData>();
  const {
    can_go_home,
    id_points = 0,
    ores = [],
    status_info = '',
    unclaimed_points = 0,
  } = data;

  return (
    <Window width={315} height={440}>
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Status">{status_info}</LabeledList.Item>
            <LabeledList.Item label="Shuttle controls">
              <Button
                disabled={!can_go_home}
                onClick={() => act('move_shuttle')}
              >
                Move shuttle
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Points">{id_points}</LabeledList.Item>
            <LabeledList.Item
              label="Unclaimed points"
              buttons={
                <Button
                  disabled={!unclaimed_points}
                  onClick={() => act('claim_points')}
                >
                  Claim points
                </Button>
              }
            >
              {unclaimed_points}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section title="Material values">
          <Table>
            <Table.Row header>
              <Table.Cell>Material</Table.Cell>
              <Table.Cell collapsing textAlign="right">
                Value
              </Table.Cell>
            </Table.Row>
            {ores.map((ore) => (
              <Table.Row key={ore.ore}>
                <Table.Cell>{toTitleCase(ore.ore)}</Table.Cell>
                <Table.Cell collapsing textAlign="right">
                  <Box color="label" inline>
                    {ore.value}
                  </Box>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table>
        </Section>
      </Window.Content>
    </Window>
  );
};
