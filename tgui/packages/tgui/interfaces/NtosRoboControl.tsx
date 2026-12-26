import {
  Button,
  LabeledList,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type RobotEntry = {
  name: string;
  mode: string;
  model: string;
  locat: string;
  bot_ref: string;
  mule_check: BooleanLike;
};

type MuleEntry = {
  name: string;
  dest?: string | null;
  power: number;
  home?: string | null;
  autoReturn: BooleanLike;
  autoPickup: BooleanLike;
  reportDelivery: BooleanLike;
  mule_ref: string;
  load?: string | null;
};

type NtosRoboControlData = {
  bots?: RobotEntry[];
  mules?: MuleEntry[];
  botcount?: number;
  id_owner?: string;
  has_id?: BooleanLike;
  have_id_slot?: BooleanLike;
  load?: string | null;
};

const getMuleByRef = (mules: MuleEntry[], ref: string) => {
  return mules.find((mule) => mule.mule_ref === ref);
};

export const NtosRoboControl = () => {
  const { act, data } = useBackend<NtosRoboControlData>();
  const { bots = [], id_owner, has_id, botcount = 0 } = data;

  return (
    <NtosWindow width={550} height={550}>
      <NtosWindow.Content scrollable>
        <Section title="Robot Control Console">
          <LabeledList>
            <LabeledList.Item label="Id Card">
              {id_owner}
              {!!has_id && (
                <Button ml={2} icon="eject" onClick={() => act('ejectcard')}>
                  Eject
                </Button>
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Bots in range">
              {botcount}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        {bots.map((robot) => (
          <RobotInfo key={robot.bot_ref} robot={robot} />
        ))}
      </NtosWindow.Content>
    </NtosWindow>
  );
};

type RobotInfoProps = {
  robot: RobotEntry;
};

const RobotInfo = ({ robot }: RobotInfoProps) => {
  const { act, data } = useBackend<NtosRoboControlData>();
  const mules = data.mules || [];
  const mule = robot.mule_check ? getMuleByRef(mules, robot.bot_ref) : null;
  const color = robot.mule_check
    ? 'rgba(110, 75, 14, 1)'
    : 'rgba(74, 59, 140, 1)';

  return (
    <Section
      title={robot.name}
      style={{
        border: `4px solid ${color}`,
      }}
      buttons={
        mule && (
          <>
            <Button
              icon="play"
              tooltip="Go to Destination."
              onClick={() =>
                act('go', {
                  robot: mule.mule_ref,
                })
              }
            />
            <Button
              icon="pause"
              tooltip="Stop Moving."
              onClick={() =>
                act('stop', {
                  robot: mule.mule_ref,
                })
              }
            />
            <Button
              icon="home"
              tooltip="Travel Home."
              tooltipPosition="bottom-start"
              onClick={() =>
                act('home', {
                  robot: mule.mule_ref,
                })
              }
            />
          </>
        )
      }
    >
      <Stack>
        <Stack.Item grow={1} basis={0}>
          <LabeledList>
            <LabeledList.Item label="Model">{robot.model}</LabeledList.Item>
            <LabeledList.Item label="Location">{robot.locat}</LabeledList.Item>
            <LabeledList.Item label="Status">{robot.mode}</LabeledList.Item>
            {mule && (
              <>
                <LabeledList.Item label="Loaded Cargo">
                  {mule.load || data.load || 'N/A'}
                </LabeledList.Item>
                <LabeledList.Item label="Home">{mule.home}</LabeledList.Item>
                <LabeledList.Item label="Destination">
                  {mule.dest || 'N/A'}
                </LabeledList.Item>
                <LabeledList.Item label="Power">
                  <ProgressBar
                    value={mule.power}
                    minValue={0}
                    maxValue={100}
                    ranges={{
                      good: [60, Infinity],
                      average: [20, 60],
                      bad: [-Infinity, 20],
                    }}
                  />
                </LabeledList.Item>
              </>
            )}
          </LabeledList>
        </Stack.Item>
        <Stack.Item width="150px">
          {mule ? (
            <>
              <Button
                fluid
                onClick={() =>
                  act('destination', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Set Destination
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('setid', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Set ID
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('sethome', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Set Home
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('unload', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Unload Cargo
              </Button>
              <Button.Checkbox
                fluid
                checked={mule.autoReturn}
                onClick={() =>
                  act('autoret', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Auto Return
              </Button.Checkbox>
              <Button.Checkbox
                fluid
                checked={mule.autoPickup}
                onClick={() =>
                  act('autopick', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Auto Pickup
              </Button.Checkbox>
              <Button.Checkbox
                fluid
                checked={mule.reportDelivery}
                onClick={() =>
                  act('report', {
                    robot: mule.mule_ref,
                  })
                }
              >
                Delivery Report
              </Button.Checkbox>
            </>
          ) : (
            <>
              <Button
                fluid
                onClick={() =>
                  act('patroloff', {
                    robot: robot.bot_ref,
                  })
                }
              >
                Stop Patrol
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('patrolon', {
                    robot: robot.bot_ref,
                  })
                }
              >
                Start Patrol
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('summon', {
                    robot: robot.bot_ref,
                  })
                }
              >
                Summon
              </Button>
              <Button
                fluid
                onClick={() =>
                  act('ejectpai', {
                    robot: robot.bot_ref,
                  })
                }
              >
                Eject PAi
              </Button>
            </>
          )}
        </Stack.Item>
      </Stack>
    </Section>
  );
};
