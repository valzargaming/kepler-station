import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AirlockPower = {
  main: number;
  main_timeleft: number;
  backup: number;
  backup_timeleft: number;
};

type AirlockWires = {
  main_1?: BooleanLike;
  main_2?: BooleanLike;
  backup_1?: BooleanLike;
  backup_2?: BooleanLike;
  shock?: BooleanLike;
  id_scanner?: BooleanLike;
  bolts?: BooleanLike;
  lights?: BooleanLike;
  safe?: BooleanLike;
  timing?: BooleanLike;
};

type AiAirlockData = {
  power?: AirlockPower;
  shock?: number;
  shock_timeleft?: number;
  id_scanner: BooleanLike;
  emergency: BooleanLike;
  locked: BooleanLike;
  lights: BooleanLike;
  safe: BooleanLike;
  speed: BooleanLike;
  welded: BooleanLike;
  opened: BooleanLike;
  wires?: AirlockWires;
};

const DANGER_COLOR_MAP: Record<number, string> = {
  2: 'good',
  1: 'average',
  0: 'bad',
};

export const AiAirlock = () => {
  return (
    <Window width={500} height={390}>
      <Window.Content>
        <PowerStatusSection />
        <DoorControlSection />
      </Window.Content>
    </Window>
  );
};

const PowerStatusSection = () => {
  const { act, data } = useBackend<AiAirlockData>();
  const power = data.power || {
    main: 0,
    main_timeleft: 0,
    backup: 0,
    backup_timeleft: 0,
  };
  const wires = data.wires || {};
  const shock = data.shock ?? 0;
  const shockTimeleft = data.shock_timeleft ?? 0;

  const statusMainColor = DANGER_COLOR_MAP[power.main] || DANGER_COLOR_MAP[0];
  const statusBackupColor =
    DANGER_COLOR_MAP[power.backup] || DANGER_COLOR_MAP[0];
  const statusElectrifyColor = DANGER_COLOR_MAP[shock] || DANGER_COLOR_MAP[0];

  return (
    <Section title="Power Status">
      <LabeledList>
        <LabeledList.Item
          label="Main"
          color={statusMainColor}
          buttons={
            <Button
              icon="lightbulb-o"
              disabled={!power.main}
              onClick={() => act('disrupt-main')}
            >
              Disrupt
            </Button>
          }
        >
          {power.main ? 'Online' : 'Offline'}{' '}
          {(!wires.main_1 || !wires.main_2) && '[Wires have been cut!]'}
          {!!(wires.main_1 && wires.main_2) &&
            power.main_timeleft > 0 &&
            `[${power.main_timeleft}s]`}
        </LabeledList.Item>
        <LabeledList.Item
          label="Backup"
          color={statusBackupColor}
          buttons={
            <Button
              icon="lightbulb-o"
              disabled={!power.backup}
              onClick={() => act('disrupt-backup')}
            >
              Disrupt
            </Button>
          }
        >
          {power.backup ? 'Online' : 'Offline'}{' '}
          {(!wires.backup_1 || !wires.backup_2) && '[Wires have been cut!]'}
          {!!(wires.backup_1 && wires.backup_2) &&
            power.backup_timeleft > 0 &&
            `[${power.backup_timeleft}s]`}
        </LabeledList.Item>
        <LabeledList.Item
          label="Electrify"
          color={statusElectrifyColor}
          buttons={
            <>
              <Button
                icon="wrench"
                disabled={!(wires.shock && shock === 0)}
                onClick={() => act('shock-restore')}
              >
                Restore
              </Button>
              <Button
                icon="bolt"
                disabled={!wires.shock}
                onClick={() => act('shock-temp')}
              >
                Temporary
              </Button>
              <Button
                icon="bolt"
                disabled={!wires.shock}
                onClick={() => act('shock-perm')}
              >
                Permanent
              </Button>
            </>
          }
        >
          {shock === 2 ? 'Safe' : 'Electrified'}{' '}
          {!wires.shock
            ? '[Wires have been cut!]'
            : shockTimeleft > 0
              ? `[${shockTimeleft}s]`
              : shockTimeleft === -1
                ? '[Permanent]'
                : ''}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const DoorControlSection = () => {
  const { act, data } = useBackend<AiAirlockData>();
  const wires = data.wires || {};

  return (
    <Section title="Access and Door Control">
      <LabeledList>
        <LabeledList.Item
          label="ID Scan"
          color="bad"
          buttons={
            <Button
              icon={data.id_scanner ? 'power-off' : 'times'}
              selected={data.id_scanner}
              disabled={!wires.id_scanner}
              onClick={() => act('idscan-toggle')}
            >
              {data.id_scanner ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.id_scanner && '[Wires have been cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Emergency Access"
          buttons={
            <Button
              icon={data.emergency ? 'power-off' : 'times'}
              selected={data.emergency}
              onClick={() => act('emergency-toggle')}
            >
              {data.emergency ? 'Enabled' : 'Disabled'}
            </Button>
          }
        />
        <LabeledList.Divider />
        <LabeledList.Item
          label="Door Bolts"
          color="bad"
          buttons={
            <Button
              icon={data.locked ? 'lock' : 'unlock'}
              selected={data.locked}
              disabled={!wires.bolts}
              onClick={() => act('bolt-toggle')}
            >
              {data.locked ? 'Lowered' : 'Raised'}
            </Button>
          }
        >
          {!wires.bolts && '[Wires have been cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Door Bolt Lights"
          color="bad"
          buttons={
            <Button
              icon={data.lights ? 'power-off' : 'times'}
              selected={data.lights}
              disabled={!wires.lights}
              onClick={() => act('light-toggle')}
            >
              {data.lights ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.lights && '[Wires have been cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Door Force Sensors"
          color="bad"
          buttons={
            <Button
              icon={data.safe ? 'power-off' : 'times'}
              selected={data.safe}
              disabled={!wires.safe}
              onClick={() => act('safe-toggle')}
            >
              {data.safe ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.safe && '[Wires have been cut!]'}
        </LabeledList.Item>
        <LabeledList.Item
          label="Door Timing Safety"
          color="bad"
          buttons={
            <Button
              icon={data.speed ? 'power-off' : 'times'}
              selected={data.speed}
              disabled={!wires.timing}
              onClick={() => act('speed-toggle')}
            >
              {data.speed ? 'Enabled' : 'Disabled'}
            </Button>
          }
        >
          {!wires.timing && '[Wires have been cut!]'}
        </LabeledList.Item>
        <LabeledList.Divider />
        <LabeledList.Item
          label="Door Control"
          color="bad"
          buttons={
            <Button
              icon={data.opened ? 'sign-out-alt' : 'sign-in-alt'}
              selected={data.opened}
              disabled={data.locked || data.welded}
              onClick={() => act('open-close')}
            >
              {data.opened ? 'Open' : 'Closed'}
            </Button>
          }
        >
          {!!(data.locked || data.welded) && (
            <span>
              [Door is {data.locked ? 'bolted' : ''}
              {data.locked && data.welded ? ' and ' : ''}
              {data.welded ? 'welded' : ''}!]
            </span>
          )}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};
