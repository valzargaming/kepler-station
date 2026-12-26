import {
  Button,
  LabeledList,
  NumberInput,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosSensor = {
  id_tag: string;
  long_name: string;
  pressure?: number;
  temperature?: number;
  gases?: Record<string, number> | never[];
};

type AtmosControlConsoleData = {
  sensors?: AtmosSensor[];
  tank?: BooleanLike;
  inputting?: BooleanLike;
  inputRate?: number;
  maxInputRate?: number;
  outputting?: BooleanLike;
  outputPressure?: number | string;
  maxOutputPressure?: number;
};

export const AtmosControlConsole = () => {
  const { act, data } = useBackend<AtmosControlConsoleData>();
  const sensors = data.sensors || [];

  return (
    <Window width={500} height={315}>
      <Window.Content scrollable>
        <Section title={data.tank ? sensors[0]?.long_name : undefined}>
          {sensors.map((sensor) => {
            const gases =
              sensor.gases && !Array.isArray(sensor.gases)
                ? Object.entries(sensor.gases)
                : [];
            return (
              <Section
                key={sensor.id_tag}
                title={!data.tank ? sensor.long_name : undefined}
              >
                <LabeledList>
                  <LabeledList.Item label="Pressure">
                    {toFixed(sensor.pressure ?? 0, 2) + ' kPa'}
                  </LabeledList.Item>
                  {!!sensor.temperature && (
                    <LabeledList.Item label="Temperature">
                      {toFixed(sensor.temperature, 2) + ' K'}
                    </LabeledList.Item>
                  )}
                  {gases.map(([gasName, gasPercent]) => (
                    <LabeledList.Item key={gasName} label={gasName}>
                      {toFixed(gasPercent, 2) + '%'}
                    </LabeledList.Item>
                  ))}
                </LabeledList>
              </Section>
            );
          })}
        </Section>
        {!!data.tank && (
          <Section
            title="Controls"
            buttons={
              <Button icon="undo" onClick={() => act('reconnect')}>
                Reconnect
              </Button>
            }
          >
            <LabeledList>
              <LabeledList.Item label="Input Injector">
                <Button
                  icon={data.inputting ? 'power-off' : 'times'}
                  selected={data.inputting}
                  onClick={() => act('input')}
                >
                  {data.inputting ? 'Injecting' : 'Off'}
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Input Rate">
                <NumberInput
                  value={data.inputRate ?? 0}
                  unit="L/s"
                  width="63px"
                  minValue={0}
                  maxValue={data.maxInputRate ?? 0}
                  onChange={(value) =>
                    act('rate', {
                      rate: value,
                    })
                  }
                />
              </LabeledList.Item>
              <LabeledList.Item label="Output Regulator">
                <Button
                  icon={data.outputting ? 'power-off' : 'times'}
                  selected={data.outputting}
                  onClick={() => act('output')}
                >
                  {data.outputting ? 'Open' : 'Closed'}
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Output Pressure">
                <NumberInput
                  value={Number(data.outputPressure) || 0}
                  unit="kPa"
                  width="75px"
                  minValue={0}
                  maxValue={data.maxOutputPressure ?? 0}
                  step={10}
                  onChange={(value) =>
                    act('pressure', {
                      pressure: value,
                    })
                  }
                />
              </LabeledList.Item>
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
