import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type CyborgEntry = {
  name: string;
  locked_down: BooleanLike;
  status: number;
  charge: number | null;
  module: string;
  synchronization: string | null;
  emagged: BooleanLike;
  ref: string;
};

type DroneEntry = {
  name: string;
  status: number;
  ref: string;
};

type RoboticsControlConsoleData = {
  can_hack: BooleanLike;
  cyborgs?: CyborgEntry[];
  drones?: DroneEntry[];
};

export const RoboticsControlConsole = () => {
  const { data } = useBackend<RoboticsControlConsoleData>();
  const [tab, setTab] = useSharedState<number>('tab', 1);
  const { can_hack, cyborgs = [], drones = [] } = data;

  return (
    <Window width={500} height={460}>
      <Window.Content scrollable>
        <Tabs>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 1}
            onClick={() => setTab(1)}
          >
            Cyborgs ({cyborgs.length})
          </Tabs.Tab>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 2}
            onClick={() => setTab(2)}
          >
            Drones ({drones.length})
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && <Cyborgs cyborgs={cyborgs} canHack={can_hack} />}
        {tab === 2 && <Drones drones={drones} />}
      </Window.Content>
    </Window>
  );
};

type CyborgsProps = {
  cyborgs: CyborgEntry[];
  canHack: BooleanLike;
};

const Cyborgs = ({ cyborgs, canHack }: CyborgsProps) => {
  const { act } = useBackend<RoboticsControlConsoleData>();

  if (!cyborgs.length) {
    return (
      <NoticeBox>No cyborg units detected within access parameters</NoticeBox>
    );
  }

  return (
    <>
      {cyborgs.map((cyborg) => (
        <Section
          key={cyborg.ref}
          title={cyborg.name}
          buttons={
            <>
              {!!canHack && !cyborg.emagged && (
                <Button
                  icon="terminal"
                  color="bad"
                  onClick={() =>
                    act('magbot', {
                      ref: cyborg.ref,
                    })
                  }
                >
                  Hack
                </Button>
              )}
              <Button.Confirm
                icon={cyborg.locked_down ? 'unlock' : 'lock'}
                color={cyborg.locked_down ? 'good' : 'default'}
                onClick={() =>
                  act('stopbot', {
                    ref: cyborg.ref,
                  })
                }
              >
                {cyborg.locked_down ? 'Release' : 'Lockdown'}
              </Button.Confirm>
              <Button.Confirm
                icon="bomb"
                color="bad"
                onClick={() =>
                  act('killbot', {
                    ref: cyborg.ref,
                  })
                }
              >
                Detonate
              </Button.Confirm>
            </>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Status">
              <Box
                color={
                  cyborg.status
                    ? 'bad'
                    : cyborg.locked_down
                      ? 'average'
                      : 'good'
                }
              >
                {cyborg.status
                  ? 'Not Responding'
                  : cyborg.locked_down
                    ? 'Locked Down'
                    : 'Nominal'}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Charge">
              <Box
                color={
                  typeof cyborg.charge !== 'number' || cyborg.charge <= 30
                    ? 'bad'
                    : cyborg.charge <= 70
                      ? 'average'
                      : 'good'
                }
              >
                {typeof cyborg.charge === 'number'
                  ? `${cyborg.charge}%`
                  : 'Not Found'}
              </Box>
            </LabeledList.Item>
            <LabeledList.Item label="Model">{cyborg.module}</LabeledList.Item>
            <LabeledList.Item label="Master AI">
              <Box color={cyborg.synchronization ? 'default' : 'average'}>
                {cyborg.synchronization || 'None'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      ))}
    </>
  );
};

type DronesProps = {
  drones: DroneEntry[];
};

const Drones = ({ drones }: DronesProps) => {
  const { act } = useBackend<RoboticsControlConsoleData>();

  if (!drones.length) {
    return (
      <NoticeBox>No drone units detected within access parameters</NoticeBox>
    );
  }

  return (
    <>
      {drones.map((drone) => (
        <Section
          key={drone.ref}
          title={drone.name}
          buttons={
            <Button.Confirm
              icon="bomb"
              color="bad"
              onClick={() =>
                act('killdrone', {
                  ref: drone.ref,
                })
              }
            >
              Detonate
            </Button.Confirm>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Status">
              <Box color={drone.status ? 'bad' : 'good'}>
                {drone.status ? 'Not Responding' : 'Nominal'}
              </Box>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      ))}
    </>
  );
};
