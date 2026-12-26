import { Button, NoticeBox, Section, Table } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type StoredMobEntry = {
  name: string;
  mob: string;
};

type GulagItemReclaimerData = {
  mobs?: StoredMobEntry[];
  can_reclaim?: BooleanLike;
};

export const GulagItemReclaimer = () => {
  const { act, data } = useBackend<GulagItemReclaimerData>();
  const { mobs = [], can_reclaim } = data;

  return (
    <Window width={325} height={400}>
      <Window.Content scrollable>
        {mobs.length === 0 ? (
          <NoticeBox>No stored items</NoticeBox>
        ) : (
          <Section title="Stored Items">
            <Table>
              {mobs.map((mob) => (
                <Table.Row key={mob.mob}>
                  <Table.Cell>{mob.name}</Table.Cell>
                  <Table.Cell textAlign="right">
                    <Button
                      disabled={!can_reclaim}
                      onClick={() =>
                        act('release_items', {
                          mobref: mob.mob,
                        })
                      }
                    >
                      Retrieve Items
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
