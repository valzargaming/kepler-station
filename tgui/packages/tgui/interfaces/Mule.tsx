import {
  Button,
  Dropdown,
  Flex,
  Input,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type MuleData = {
  on: BooleanLike;
  locked: BooleanLike;
  siliconUser?: BooleanLike;
  cell: BooleanLike;
  cellPercent?: number | null;
  load?: string | null;
  mode?: string;
  modeStatus?: string;
  haspai: BooleanLike;
  autoReturn: BooleanLike;
  autoPickup: BooleanLike;
  reportDelivery: BooleanLike;
  destination?: string | null;
  home?: string;
  id?: string;
  destinations?: string[];
};

export const Mule = () => {
  const { act, data } = useBackend<MuleData>();
  const {
    on,
    cell,
    cellPercent,
    load,
    mode = 'Ready',
    modeStatus,
    haspai,
    autoReturn,
    autoPickup,
    reportDelivery,
    destination,
    home,
    id = '',
    destinations = [],
  } = data;
  const locked = Boolean(data.locked && !data.siliconUser);

  return (
    <Window width={350} height={425}>
      <Window.Content scrollable>
        <InterfaceLockNoticeBox />
        <Section
          title="Status"
          minHeight="110px"
          buttons={
            !locked && (
              <Button
                icon={on ? 'power-off' : 'times'}
                selected={on}
                onClick={() => act('power')}
              >
                {on ? 'On' : 'Off'}
              </Button>
            )
          }
        >
          <ProgressBar
            value={cell ? (cellPercent ?? 0) / 100 : 0}
            color={cell ? 'good' : 'bad'}
          />
          <Flex mt={1}>
            <Flex.Item grow={1} basis={0}>
              <LabeledList>
                <LabeledList.Item label="Mode" color={modeStatus || undefined}>
                  {mode}
                </LabeledList.Item>
              </LabeledList>
            </Flex.Item>
            <Flex.Item grow={1} basis={0}>
              <LabeledList>
                <LabeledList.Item
                  label="Load"
                  color={load ? 'good' : 'average'}
                >
                  {load || 'None'}
                </LabeledList.Item>
              </LabeledList>
            </Flex.Item>
          </Flex>
        </Section>
        {!locked && (
          <Section
            title="Controls"
            buttons={
              <>
                {!!load && (
                  <Button icon="eject" onClick={() => act('unload')}>
                    Unload
                  </Button>
                )}
                {!!haspai && (
                  <Button icon="eject" onClick={() => act('ejectpai')}>
                    Eject PAI
                  </Button>
                )}
              </>
            }
          >
            <LabeledList>
              <LabeledList.Item label="ID">
                <Input
                  expensive
                  value={id}
                  onChange={(value) => act('setid', { value })}
                />
              </LabeledList.Item>
              <LabeledList.Item label="Destination">
                <Dropdown
                  over
                  selected={destination || 'None'}
                  options={destinations}
                  width="150px"
                  onSelected={(value) => act('destination', { value })}
                />
                <Button icon="stop" onClick={() => act('stop')}>
                  Stop
                </Button>
                <Button icon="play" onClick={() => act('go')}>
                  Go
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Home">
                <Dropdown
                  over
                  selected={home || 'None'}
                  options={destinations}
                  width="150px"
                  onSelected={(value) => act('sethome', { value })}
                />
                <Button icon="home" onClick={() => act('home')}>
                  Go Home
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Settings">
                <Button.Checkbox
                  checked={autoReturn}
                  onClick={() => act('autoret')}
                >
                  Auto-Return
                </Button.Checkbox>
                <br />
                <Button.Checkbox
                  checked={autoPickup}
                  onClick={() => act('autopick')}
                >
                  Auto-Pickup
                </Button.Checkbox>
                <br />
                <Button.Checkbox
                  checked={reportDelivery}
                  onClick={() => act('report')}
                >
                  Report Delivery
                </Button.Checkbox>
              </LabeledList.Item>
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
