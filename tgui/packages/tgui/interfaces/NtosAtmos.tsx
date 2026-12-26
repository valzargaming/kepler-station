import { LabeledList, ProgressBar, Section } from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';

import { useBackend } from '../backend';
import { getGasColor, getGasLabel } from '../constants';
import { NtosWindow } from '../layouts';

type GasEntry = {
  name: string;
  percentage: number;
};

type NtosAtmosData = {
  AirTemp?: number;
  AirPressure?: number;
  AirData?: (GasEntry | Record<string, never> | never[])[];
};

const GAS_NAME_TO_ID: Record<string, string> = {
  oxygen: 'o2',
  nitrogen: 'n2',
  'carbon dioxide': 'co2',
  'water vapor': 'water_vapor',
  'hyper-noblium': 'hypernoblium',
  'nitrous oxide': 'n2o',
  nitryl: 'no2',
  'proto nitrate': 'proto_nitrate',
};

const resolveGasId = (name: string) => {
  const key = name.toLowerCase();
  return GAS_NAME_TO_ID[key] ?? key;
};

export const NtosAtmos = () => {
  const { data } = useBackend<NtosAtmosData>();
  const airTemp = data.AirTemp ?? 0;
  const airPressure = data.AirPressure ?? 0;
  const gases = (data.AirData || [])
    .filter(
      (gas): gas is GasEntry =>
        Boolean(gas) &&
        !Array.isArray(gas) &&
        typeof gas.name === 'string' &&
        gas.name.length > 0 &&
        typeof gas.percentage === 'number' &&
        gas.percentage >= 0.01,
    )
    .sort((a, b) => b.percentage - a.percentage);
  const gasMaxPercentage = Math.max(1, ...gases.map((gas) => gas.percentage));

  return (
    <NtosWindow width={300} height={350}>
      <NtosWindow.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Temperature">{airTemp}°C</LabeledList.Item>
            <LabeledList.Item label="Pressure">
              {airPressure} kPa
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section>
          <LabeledList>
            {gases.map((gas) => {
              const gasId = resolveGasId(gas.name);
              return (
                <LabeledList.Item
                  key={gas.name}
                  label={getGasLabel(gasId, gas.name)}
                >
                  <ProgressBar
                    color={getGasColor(gasId)}
                    value={gas.percentage}
                    minValue={0}
                    maxValue={gasMaxPercentage}
                  >
                    {`${toFixed(gas.percentage, 2)}%`}
                  </ProgressBar>
                </LabeledList.Item>
              );
            })}
          </LabeledList>
        </Section>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
