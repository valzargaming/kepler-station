import { Button, Section, Stack, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ExcitedGroup = {
  jump_to: string;
  group: string;
  area: string;
  breakdown: number;
  dismantle: number;
  size: number;
  should_show: BooleanLike;
  max_share: number;
};

type AtmosControlPanelData = {
  excited_groups?: ExcitedGroup[];
  active_size?: number;
  hotspots_size?: number;
  excited_size?: number;
  conducting_size?: number;
  frozen?: BooleanLike;
  show_all?: BooleanLike;
  fire_count?: number;
  display_max?: BooleanLike;
  showing_user?: BooleanLike;
};

export const AtmosControlPanel = () => {
  const { act, data } = useBackend<AtmosControlPanelData>();
  const {
    active_size = 0,
    hotspots_size = 0,
    excited_size = 0,
    conducting_size = 0,
    frozen,
    show_all,
    fire_count = 0,
    display_max,
    showing_user,
  } = data;

  const groups = (data.excited_groups || [])
    .map((group, i) => ({
      ...group,
      id: `${group.area}${i}`,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  return (
    <Window title="SSAir Control Panel" width={900} height={500}>
      <Window.Content>
        <Stack vertical fill>
          <Stack.Item>
            <Section>
              <Stack justify="space-between" align="baseline">
                <Stack.Item>
                  <Button
                    color={frozen ? 'good' : 'bad'}
                    onClick={() => act('toggle-freeze')}
                  >
                    {frozen ? 'Freeze Subsystem' : 'Unfreeze Subsystem'}
                  </Button>
                </Stack.Item>
                <Stack.Item>Fire Cnt: {fire_count}</Stack.Item>
                <Stack.Item>Active Turfs: {active_size}</Stack.Item>
                <Stack.Item>Excited Groups: {excited_size}</Stack.Item>
                <Stack.Item>Hotspots: {hotspots_size}</Stack.Item>
                <Stack.Item>Superconductors: {conducting_size}</Stack.Item>
                <Stack.Item>
                  <Button.Checkbox
                    checked={showing_user}
                    onClick={() => act('toggle_user_display')}
                  >
                    Personal View
                  </Button.Checkbox>
                </Stack.Item>
                <Stack.Item>
                  <Button.Checkbox
                    checked={show_all}
                    onClick={() => act('toggle_show_all')}
                  >
                    Display all
                  </Button.Checkbox>
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>
          <Stack.Item grow>
            <Section fill scrollable>
              <Table>
                <Table.Row header>
                  <Table.Cell>Area Name</Table.Cell>
                  <Table.Cell collapsing>Breakdown</Table.Cell>
                  <Table.Cell collapsing>Dismantle</Table.Cell>
                  <Table.Cell collapsing>Turfs</Table.Cell>
                  <Table.Cell collapsing>
                    {!!display_max && 'Max Share'}
                  </Table.Cell>
                  <Table.Cell collapsing>Display</Table.Cell>
                </Table.Row>
                {groups.map((group) => (
                  <Table.Row key={group.id}>
                    <Table.Cell>
                      <Button
                        onClick={() =>
                          act('move-to-target', {
                            spot: group.jump_to,
                          })
                        }
                      >
                        {group.area}
                      </Button>
                    </Table.Cell>
                    <Table.Cell collapsing>{group.breakdown}</Table.Cell>
                    <Table.Cell collapsing>{group.dismantle}</Table.Cell>
                    <Table.Cell collapsing>{group.size}</Table.Cell>
                    <Table.Cell collapsing>
                      {!!display_max && group.max_share}
                    </Table.Cell>
                    <Table.Cell collapsing>
                      <Button.Checkbox
                        checked={group.should_show}
                        onClick={() =>
                          act('toggle_show_group', {
                            group: group.group,
                          })
                        }
                      />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
