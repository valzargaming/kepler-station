import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type PowerChannel = {
  title: string;
  powerLoad: string;
  status: number;
  topicParams: {
    auto: Record<string, number>;
    on: Record<string, number>;
    off: Record<string, number>;
  };
};

type ApcData = {
  locked: BooleanLike;
  failTime: number;
  isOperating: BooleanLike;
  externalPower: number;
  powerCellStatus: number | null;
  chargeMode: BooleanLike;
  chargingStatus: number;
  totalLoad: string;
  coverLocked: BooleanLike;
  siliconUser: BooleanLike;
  malfStatus: number;
  emergencyLights: BooleanLike;
  nightshiftLights: BooleanLike;
  powerChannels: PowerChannel[];
};

const powerStatusMap: Record<
  number,
  { color: string; externalPowerText: string; chargingText: string }
> = {
  2: {
    color: 'good',
    externalPowerText: 'External Power',
    chargingText: 'Fully Charged',
  },
  1: {
    color: 'average',
    externalPowerText: 'Low External Power',
    chargingText: 'Charging',
  },
  0: {
    color: 'bad',
    externalPowerText: 'No External Power',
    chargingText: 'Not Charging',
  },
};

const malfMap: Record<
  number,
  { icon: string; content: string; action: string }
> = {
  1: {
    icon: 'terminal',
    content: 'Override Programming',
    action: 'hack',
  },
  2: {
    icon: 'caret-square-down',
    content: 'Shunt Core Process',
    action: 'occupy',
  },
  3: {
    icon: 'caret-square-left',
    content: 'Return to Main Core',
    action: 'deoccupy',
  },
  4: {
    icon: 'caret-square-down',
    content: 'Shunt Core Process',
    action: 'occupy',
  },
};

export const Apc = () => {
  return (
    <Window width={450} height={445}>
      <Window.Content scrollable>
        <ApcContent />
      </Window.Content>
    </Window>
  );
};

const ApcContent = () => {
  const { act, data } = useBackend<ApcData>();
  const locked = Boolean(data.locked && !data.siliconUser);
  const externalPowerStatus =
    powerStatusMap[data.externalPower] || powerStatusMap[0];
  const chargingStatus =
    powerStatusMap[data.chargingStatus] || powerStatusMap[0];
  const channelArray = data.powerChannels || [];
  const malfStatus = malfMap[data.malfStatus];
  const cellStatus = data.powerCellStatus;

  if (data.failTime > 0) {
    return (
      <NoticeBox>
        <b>
          <h3>SYSTEM FAILURE</h3>
        </b>
        <i>I/O regulators malfunction detected! Waiting for system reboot...</i>
        <br />
        Automatic reboot in {data.failTime} seconds...{' '}
        <Button icon="sync" onClick={() => act('reboot')}>
          Reboot Now
        </Button>
      </NoticeBox>
    );
  }

  return (
    <>
      <InterfaceLockNoticeBox />
      <Section title="Power Status">
        <LabeledList>
          <LabeledList.Item
            label="Main Breaker"
            color={externalPowerStatus.color}
            buttons={
              <Button
                icon={data.isOperating ? 'power-off' : 'times'}
                selected={data.isOperating && !locked}
                disabled={locked}
                onClick={() => act('breaker')}
              >
                {data.isOperating ? 'On' : 'Off'}
              </Button>
            }
          >
            [ {externalPowerStatus.externalPowerText} ]
          </LabeledList.Item>
          <LabeledList.Item label="Power Cell">
            {cellStatus === null || cellStatus === undefined ? (
              <Box color="bad">No Cell Installed</Box>
            ) : (
              <ProgressBar color="good" value={cellStatus / 100} />
            )}
          </LabeledList.Item>
          <LabeledList.Item
            label="Charge Mode"
            color={chargingStatus.color}
            buttons={
              <Button
                icon={data.chargeMode ? 'sync' : 'times'}
                disabled={locked}
                onClick={() => act('charge')}
              >
                {data.chargeMode ? 'Auto' : 'Off'}
              </Button>
            }
          >
            [ {chargingStatus.chargingText} ]
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <Section title="Power Channels">
        <LabeledList>
          {channelArray.map((channel) => {
            const { topicParams } = channel;
            return (
              <LabeledList.Item
                key={channel.title}
                label={channel.title}
                buttons={
                  <>
                    <Box
                      inline
                      mx={2}
                      color={channel.status >= 2 ? 'good' : 'bad'}
                    >
                      {channel.status >= 2 ? 'On' : 'Off'}
                    </Box>
                    <Button
                      icon="sync"
                      selected={
                        !locked &&
                        (channel.status === 1 || channel.status === 3)
                      }
                      disabled={locked}
                      onClick={() => act('channel', topicParams.auto)}
                    >
                      Auto
                    </Button>
                    <Button
                      icon="power-off"
                      selected={!locked && channel.status === 2}
                      disabled={locked}
                      onClick={() => act('channel', topicParams.on)}
                    >
                      On
                    </Button>
                    <Button
                      icon="times"
                      selected={!locked && channel.status === 0}
                      disabled={locked}
                      onClick={() => act('channel', topicParams.off)}
                    >
                      Off
                    </Button>
                  </>
                }
              >
                {channel.powerLoad}
              </LabeledList.Item>
            );
          })}
          <LabeledList.Item label="Total Load">
            <b>{data.totalLoad}</b>
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <Section
        title="Misc"
        buttons={
          !!data.siliconUser && (
            <>
              {malfStatus && (
                <Button
                  icon={malfStatus.icon}
                  color="bad"
                  onClick={() => act(malfStatus.action)}
                >
                  {malfStatus.content}
                </Button>
              )}
              <Button icon="lightbulb-o" onClick={() => act('overload')}>
                Overload
              </Button>
            </>
          )
        }
      >
        <LabeledList>
          <LabeledList.Item
            label="Cover Lock"
            buttons={
              <Button
                icon={data.coverLocked ? 'lock' : 'unlock'}
                disabled={locked}
                onClick={() => act('cover')}
              >
                {data.coverLocked ? 'Engaged' : 'Disengaged'}
              </Button>
            }
          />
          <LabeledList.Item
            label="Emergency Lighting"
            buttons={
              <Button
                icon="lightbulb-o"
                disabled={locked}
                onClick={() => act('emergency_lighting')}
              >
                {data.emergencyLights ? 'Enabled' : 'Disabled'}
              </Button>
            }
          />
          <LabeledList.Item
            label="Night Shift Lighting"
            buttons={
              <Button
                icon="lightbulb-o"
                onClick={() => act('toggle_nightshift')}
              >
                {data.nightshiftLights ? 'Enabled' : 'Disabled'}
              </Button>
            }
          />
        </LabeledList>
      </Section>
    </>
  );
};
