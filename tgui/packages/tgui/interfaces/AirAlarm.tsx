import { Fragment, useState } from 'react';
import {
  Box,
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';
import { decodeHtmlEntities } from 'tgui-core/string';

import { useBackend } from '../backend';
import { getGasLabel } from '../constants';
import { Window } from '../layouts';
import { InterfaceLockNoticeBox } from './common/InterfaceLockNoticeBox';

type EnvEntry = {
  name: string;
  value: number;
  unit: string;
  danger_level: number;
};

type VentData = {
  id_tag: string;
  long_name: string;
  power: BooleanLike;
  checks: number;
  excheck: BooleanLike;
  incheck: BooleanLike;
  direction: BooleanLike;
  external: number;
  internal: number;
  extdefault: BooleanLike;
  intdefault: BooleanLike;
};

type ScrubberFilter = {
  gas_id: string;
  gas_name: string;
  enabled: BooleanLike;
};

type ScrubberData = {
  id_tag: string;
  long_name: string;
  power: BooleanLike;
  scrubbing: BooleanLike;
  widenet: BooleanLike;
  filter_types: ScrubberFilter[];
};

type AlarmMode = {
  name: string;
  mode: number;
  selected: BooleanLike;
  danger: BooleanLike;
};

type ThresholdSetting = {
  env: string;
  val: string;
  selected: number;
};

type ThresholdRow = {
  name: string;
  settings: ThresholdSetting[];
};

type AirAlarmData = {
  locked: BooleanLike;
  siliconUser: BooleanLike;
  emagged: BooleanLike;
  danger_level: number;
  atmos_alarm: BooleanLike;
  fire_alarm: BooleanLike;
  environment_data?: EnvEntry[];
  vents?: VentData[];
  scrubbers?: ScrubberData[];
  mode?: number;
  modes?: AlarmMode[];
  thresholds?: ThresholdRow[];
};

type ScreenKey = 'home' | 'vents' | 'scrubbers' | 'modes' | 'thresholds';

const dangerMap: Record<number, { color: string; localStatusText: string }> = {
  0: {
    color: 'good',
    localStatusText: 'Optimal',
  },
  1: {
    color: 'average',
    localStatusText: 'Caution',
  },
  2: {
    color: 'bad',
    localStatusText: 'Danger (Internals Required)',
  },
};

export const AirAlarm = () => {
  const { data } = useBackend<AirAlarmData>();
  const locked = Boolean(data.locked && !data.siliconUser);
  return (
    <Window width={440} height={650}>
      <Window.Content scrollable>
        <InterfaceLockNoticeBox />
        <AirAlarmStatus />
        {!locked && <AirAlarmControl />}
      </Window.Content>
    </Window>
  );
};

const AirAlarmStatus = () => {
  const { data } = useBackend<AirAlarmData>();
  const entries = (data.environment_data || []).filter(
    (entry) => entry.value >= 0.01,
  );
  const localStatus = dangerMap[data.danger_level] || dangerMap[0];

  return (
    <Section title="Air Status">
      <LabeledList>
        {entries.length > 0 ? (
          <>
            {entries.map((entry) => {
              const status = dangerMap[entry.danger_level] || dangerMap[0];
              return (
                <LabeledList.Item
                  key={entry.name}
                  label={entry.name}
                  color={status.color}
                >
                  {toFixed(entry.value, 2)}
                  {entry.unit}
                </LabeledList.Item>
              );
            })}
            <LabeledList.Item label="Local status" color={localStatus.color}>
              {localStatus.localStatusText}
            </LabeledList.Item>
            <LabeledList.Item
              label="Area status"
              color={data.atmos_alarm || data.fire_alarm ? 'bad' : 'good'}
            >
              {data.atmos_alarm
                ? 'Atmosphere Alarm'
                : data.fire_alarm
                  ? 'Fire Alarm'
                  : 'Nominal'}
            </LabeledList.Item>
          </>
        ) : (
          <LabeledList.Item label="Warning" color="bad">
            Cannot obtain air sample for analysis.
          </LabeledList.Item>
        )}
        {!!data.emagged && (
          <LabeledList.Item label="Warning" color="bad">
            Safety measures offline. Device may exhibit abnormal behavior.
          </LabeledList.Item>
        )}
      </LabeledList>
    </Section>
  );
};

const SCREEN_TITLES: Record<ScreenKey, string> = {
  home: 'Air Controls',
  vents: 'Vent Controls',
  scrubbers: 'Scrubber Controls',
  modes: 'Operating Mode',
  thresholds: 'Alarm Thresholds',
};

const AirAlarmControl = () => {
  const [screen, setScreen] = useState<ScreenKey>('home');

  return (
    <Section
      title={SCREEN_TITLES[screen]}
      buttons={
        screen !== 'home' && (
          <Button icon="arrow-left" onClick={() => setScreen('home')}>
            Back
          </Button>
        )
      }
    >
      {screen === 'home' && <AirAlarmControlHome onNavigate={setScreen} />}
      {screen === 'vents' && <AirAlarmControlVents />}
      {screen === 'scrubbers' && <AirAlarmControlScrubbers />}
      {screen === 'modes' && <AirAlarmControlModes />}
      {screen === 'thresholds' && <AirAlarmControlThresholds />}
    </Section>
  );
};

const AirAlarmControlHome = ({
  onNavigate,
}: {
  onNavigate: (next: ScreenKey) => void;
}) => {
  const { act, data } = useBackend<AirAlarmData>();
  const { mode, atmos_alarm } = data;

  return (
    <>
      <Button
        icon={atmos_alarm ? 'exclamation-triangle' : 'exclamation'}
        color={atmos_alarm ? 'caution' : undefined}
        onClick={() => act(atmos_alarm ? 'reset' : 'alarm')}
      >
        Area Atmosphere Alarm
      </Button>
      <Box mt={1} />
      <Button
        icon={mode === 3 ? 'exclamation-triangle' : 'exclamation'}
        color={mode === 3 ? 'danger' : undefined}
        onClick={() =>
          act('mode', {
            mode: mode === 3 ? 1 : 3,
          })
        }
      >
        Panic Siphon
      </Button>
      <Box mt={2} />
      <Button icon="sign-out-alt" onClick={() => onNavigate('vents')}>
        Vent Controls
      </Button>
      <Box mt={1} />
      <Button icon="filter" onClick={() => onNavigate('scrubbers')}>
        Scrubber Controls
      </Button>
      <Box mt={1} />
      <Button icon="cog" onClick={() => onNavigate('modes')}>
        Operating Mode
      </Button>
      <Box mt={1} />
      <Button icon="chart-bar" onClick={() => onNavigate('thresholds')}>
        Alarm Thresholds
      </Button>
    </>
  );
};

const AirAlarmVent = ({ vent }: { vent: VentData }) => {
  const { act } = useBackend<AirAlarmData>();
  const {
    id_tag,
    long_name,
    power,
    checks,
    excheck,
    incheck,
    direction,
    external,
    internal,
    extdefault,
    intdefault,
  } = vent;

  return (
    <Section
      title={decodeHtmlEntities(long_name)}
      buttons={
        <Button
          icon={power ? 'power-off' : 'times'}
          selected={power}
          onClick={() =>
            act('power', {
              id_tag,
              val: Number(!power),
            })
          }
        >
          {power ? 'On' : 'Off'}
        </Button>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Mode">
          <Button
            icon="sign-in-alt"
            color={direction ? undefined : 'danger'}
            onClick={() =>
              act('direction', {
                id_tag,
                val: Number(!direction),
              })
            }
          >
            {direction ? 'Pressurizing' : 'Scrubbing'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Pressure Regulator">
          <Button
            icon="sign-in-alt"
            selected={incheck}
            onClick={() =>
              act('incheck', {
                id_tag,
                val: checks,
              })
            }
          >
            Internal
          </Button>
          <Button
            icon="sign-out-alt"
            selected={excheck}
            onClick={() =>
              act('excheck', {
                id_tag,
                val: checks,
              })
            }
          >
            External
          </Button>
        </LabeledList.Item>
        {!!incheck && (
          <LabeledList.Item label="Internal Target">
            <NumberInput
              value={Math.round(internal)}
              unit="kPa"
              width="75px"
              minValue={0}
              step={10}
              maxValue={5066}
              onChange={(value) =>
                act('set_internal_pressure', {
                  id_tag,
                  value,
                })
              }
            />
            <Button
              icon="undo"
              disabled={intdefault}
              onClick={() =>
                act('reset_internal_pressure', {
                  id_tag,
                })
              }
            >
              Reset
            </Button>
          </LabeledList.Item>
        )}
        {!!excheck && (
          <LabeledList.Item label="External Target">
            <NumberInput
              value={Math.round(external)}
              unit="kPa"
              width="75px"
              minValue={0}
              step={10}
              maxValue={5066}
              onChange={(value) =>
                act('set_external_pressure', {
                  id_tag,
                  value,
                })
              }
            />
            <Button
              icon="undo"
              disabled={extdefault}
              onClick={() =>
                act('reset_external_pressure', {
                  id_tag,
                })
              }
            >
              Reset
            </Button>
          </LabeledList.Item>
        )}
      </LabeledList>
    </Section>
  );
};

const AirAlarmScrubber = ({ scrubber }: { scrubber: ScrubberData }) => {
  const { act } = useBackend<AirAlarmData>();
  const { long_name, power, scrubbing, id_tag, widenet, filter_types } =
    scrubber;

  return (
    <Section
      title={decodeHtmlEntities(long_name)}
      buttons={
        <Button
          icon={power ? 'power-off' : 'times'}
          selected={power}
          onClick={() =>
            act('power', {
              id_tag,
              val: Number(!power),
            })
          }
        >
          {power ? 'On' : 'Off'}
        </Button>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Mode">
          <Button
            icon={scrubbing ? 'filter' : 'sign-in-alt'}
            color={scrubbing ? undefined : 'danger'}
            onClick={() =>
              act('scrubbing', {
                id_tag,
                val: Number(!scrubbing),
              })
            }
          >
            {scrubbing ? 'Scrubbing' : 'Siphoning'}
          </Button>
          <Button
            icon={widenet ? 'expand' : 'compress'}
            selected={widenet}
            onClick={() =>
              act('widenet', {
                id_tag,
                val: Number(!widenet),
              })
            }
          >
            {widenet ? 'Expanded range' : 'Normal range'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Filters">
          {scrubbing
            ? (filter_types || []).map((filter) => (
                <Button
                  key={filter.gas_id}
                  icon={filter.enabled ? 'check-square-o' : 'square-o'}
                  tooltip={filter.gas_name}
                  selected={filter.enabled}
                  onClick={() =>
                    act('toggle_filter', {
                      id_tag,
                      val: filter.gas_id,
                    })
                  }
                >
                  {getGasLabel(filter.gas_id, filter.gas_name)}
                </Button>
              ))
            : 'N/A'}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const AirAlarmControlVents = () => {
  const { data } = useBackend<AirAlarmData>();
  const vents = data.vents || [];
  if (vents.length === 0) {
    return <>Nothing to show</>;
  }
  return (
    <>
      {vents.map((vent) => (
        <AirAlarmVent key={vent.id_tag} vent={vent} />
      ))}
    </>
  );
};

const AirAlarmControlScrubbers = () => {
  const { data } = useBackend<AirAlarmData>();
  const scrubbers = data.scrubbers || [];
  if (scrubbers.length === 0) {
    return <>Nothing to show</>;
  }
  return (
    <>
      {scrubbers.map((scrubber) => (
        <AirAlarmScrubber key={scrubber.id_tag} scrubber={scrubber} />
      ))}
    </>
  );
};

const AirAlarmControlModes = () => {
  const { act, data } = useBackend<AirAlarmData>();
  const modes = data.modes || [];
  if (modes.length === 0) {
    return <>Nothing to show</>;
  }
  return (
    <>
      {modes.map((mode) => (
        <Fragment key={mode.mode}>
          <Button
            icon={mode.selected ? 'check-square-o' : 'square-o'}
            selected={mode.selected}
            color={mode.selected && mode.danger ? 'danger' : undefined}
            onClick={() => act('mode', { mode: mode.mode })}
          >
            {mode.name}
          </Button>
          <Box mt={1} />
        </Fragment>
      ))}
    </>
  );
};

const AirAlarmControlThresholds = () => {
  const { act, data } = useBackend<AirAlarmData>();
  const thresholds = data.thresholds || [];
  return (
    <table className="LabeledList" style={{ width: '100%' }}>
      <thead>
        <tr>
          <td />
          <td className="color-bad">min2</td>
          <td className="color-average">min1</td>
          <td className="color-average">max1</td>
          <td className="color-bad">max2</td>
        </tr>
      </thead>
      <tbody>
        {thresholds.map((threshold) => (
          <tr key={threshold.name}>
            <td className="LabeledList__label">{threshold.name}</td>
            {threshold.settings.map((setting) => (
              <td key={setting.val}>
                <Button
                  onClick={() =>
                    act('threshold', {
                      env: setting.env,
                      var: setting.val,
                    })
                  }
                >
                  {toFixed(setting.selected, 2)}
                </Button>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
