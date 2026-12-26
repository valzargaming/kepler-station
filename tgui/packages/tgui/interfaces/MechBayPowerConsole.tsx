import {
  AnimatedNumber,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MechCell = {
  charge: number;
  maxcharge: number;
};

type MechInfo = {
  health: number;
  maxhealth: number;
  name?: string;
  cell?: MechCell | null;
};

type RechargePort = {
  mech?: MechInfo | null;
};

type MechBayPowerConsoleData = {
  recharge_port?: RechargePort | null;
};

export const MechBayPowerConsole = () => {
  const { act, data } = useBackend<MechBayPowerConsoleData>();
  const { recharge_port } = data;
  const mech = recharge_port?.mech;
  const cell = mech?.cell;

  return (
    <Window width={400} height={200}>
      <Window.Content>
        <Section
          title="Mech status"
          textAlign="center"
          buttons={
            <Button icon="sync" onClick={() => act('reconnect')}>
              Sync
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item label="Integrity">
              {!recharge_port ? (
                <NoticeBox>No power port detected. Please re-sync.</NoticeBox>
              ) : !mech ? (
                <NoticeBox>No mech detected.</NoticeBox>
              ) : (
                <ProgressBar
                  value={mech.maxhealth > 0 ? mech.health / mech.maxhealth : 0}
                  ranges={{
                    good: [0.7, Infinity],
                    average: [0.3, 0.7],
                    bad: [-Infinity, 0.3],
                  }}
                />
              )}
            </LabeledList.Item>
            <LabeledList.Item label="Power">
              {!recharge_port ? (
                <NoticeBox>No power port detected. Please re-sync.</NoticeBox>
              ) : !mech ? (
                <NoticeBox>No mech detected.</NoticeBox>
              ) : !cell ? (
                <NoticeBox>No cell is installed.</NoticeBox>
              ) : (
                <ProgressBar
                  value={cell.maxcharge > 0 ? cell.charge / cell.maxcharge : 0}
                  ranges={{
                    good: [0.7, Infinity],
                    average: [0.3, 0.7],
                    bad: [-Infinity, 0.3],
                  }}
                >
                  <AnimatedNumber value={cell.charge} />
                  {` / ${cell.maxcharge}`}
                </ProgressBar>
              )}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
