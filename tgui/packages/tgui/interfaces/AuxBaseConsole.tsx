import { Button, NoticeBox, Section, Table, Tabs } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';
import { ShuttleConsoleContent } from './ShuttleConsole';

type AuxBaseTurret = {
  name: string;
  integrity: number;
  status: string;
  direction: string;
  distance: number;
  ref: string;
};

type AuxBaseConsoleData = {
  type?: string;
  blind_drop?: BooleanLike;
  turrets?: AuxBaseTurret[];
};

const STATUS_COLOR_KEYS: Record<string, string> = {
  ERROR: 'bad',
  Disabled: 'bad',
  Firing: 'average',
  'All Clear': 'good',
};

export const AuxBaseConsole = () => {
  const { data } = useBackend<AuxBaseConsoleData>();
  const [tab, setTab] = useSharedState('tab', 1);
  const { type, blind_drop, turrets = [] } = data;

  return (
    <Window
      width={turrets.length ? 620 : 350}
      height={turrets.length ? 310 : 260}
    >
      <Window.Content scrollable={!!turrets.length}>
        <Tabs>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 1}
            onClick={() => setTab(1)}
          >
            {type === 'shuttle' ? 'Shuttle Launch' : 'Base Launch'}
          </Tabs.Tab>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 2}
            onClick={() => setTab(2)}
          >
            Turrets ({turrets.length})
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && (
          <ShuttleConsoleContent type={type} blind_drop={blind_drop} />
        )}
        {tab === 2 && <AuxBaseConsoleContent />}
      </Window.Content>
    </Window>
  );
};

export const AuxBaseConsoleContent = () => {
  const { act, data } = useBackend<AuxBaseConsoleData>();
  const { turrets = [] } = data;

  return (
    <Section
      title="Turret Control"
      buttons={
        !!turrets.length && (
          <Button icon="power-off" onClick={() => act('turrets_power')}>
            Toggle Power
          </Button>
        )
      }
    >
      {!turrets.length ? (
        <NoticeBox>No connected turrets</NoticeBox>
      ) : (
        <Table textAlign="center">
          <Table.Row header>
            <Table.Cell>Unit</Table.Cell>
            <Table.Cell>Condition</Table.Cell>
            <Table.Cell>Status</Table.Cell>
            <Table.Cell>Direction</Table.Cell>
            <Table.Cell>Distance</Table.Cell>
            <Table.Cell>Power</Table.Cell>
          </Table.Row>
          {turrets.map((turret) => (
            <Table.Row key={turret.ref}>
              <Table.Cell bold p={0.5}>
                {turret.name}
              </Table.Cell>
              <Table.Cell p={0.5}>{Math.round(turret.integrity)}%</Table.Cell>
              <Table.Cell
                p={0.5}
                color={STATUS_COLOR_KEYS[turret.status] || 'bad'}
              >
                {turret.status}
              </Table.Cell>
              <Table.Cell p={0.5}>{turret.direction}</Table.Cell>
              <Table.Cell p={0.5}>{turret.distance}m</Table.Cell>
              <Table.Cell p={0.5}>
                <Button
                  icon="power-off"
                  onClick={() =>
                    act('single_turret_power', {
                      single_turret_power: turret.ref,
                    })
                  }
                >
                  Toggle
                </Button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      )}
    </Section>
  );
};
