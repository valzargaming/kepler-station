import type { ReactNode } from 'react';
import { Chart, ProgressBar, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type RbmkStatsData = {
  powerData?: number[];
  psiData?: number[];
  tempInputData?: number[];
  tempOutputdata?: number[];
  coolantInput?: number;
  coolantOutput?: number;
  power?: number;
  psi?: number;
};

export const RbmkStats = () => {
  return (
    <Window theme="ntos" width={500} height={500}>
      <Window.Content scrollable>
        <RbmkStatsContent />
      </Window.Content>
    </Window>
  );
};

type RbmkStatsContentProps = {
  buttons?: ReactNode;
};

export const RbmkStatsContent = ({ buttons }: RbmkStatsContentProps) => {
  const { data } = useBackend<RbmkStatsData>();
  const { power = 0, psi = 0, coolantInput = 0, coolantOutput = 0 } = data;
  const powerData: [number, number][] = (data.powerData || []).map(
    (value, i) => [i, value],
  );
  const psiData: [number, number][] = (data.psiData || []).map((value, i) => [
    i,
    value,
  ]);
  const tempInputData: [number, number][] = (data.tempInputData || []).map(
    (value, i) => [i, value],
  );
  const tempOutputdata: [number, number][] = (data.tempOutputdata || []).map(
    (value, i) => [i, value],
  );

  return (
    <>
      <Section title="Legend:" buttons={buttons}>
        Reactor Power (%):
        <ProgressBar value={power} minValue={0} maxValue={100} color="yellow" />
        <br />
        Reactor Pressure (PSI):
        <ProgressBar value={psi} minValue={0} maxValue={2000} color="white">
          {psi} PSI
        </ProgressBar>
        Coolant temperature (°C):
        <ProgressBar
          value={coolantInput}
          minValue={-273.15}
          maxValue={1227}
          color="blue"
        >
          {coolantInput} °C
        </ProgressBar>
        Outlet temperature (°C):
        <ProgressBar
          value={coolantOutput}
          minValue={-273.15}
          maxValue={1227}
          color="bad"
        >
          {coolantOutput} °C
        </ProgressBar>
      </Section>
      <Section title="Reactor Statistics:" position="relative" height="200px">
        <Chart.Line
          fillPositionedParent
          data={powerData}
          rangeX={[0, Math.max(powerData.length - 1, 1)]}
          rangeY={[0, 1500]}
          strokeColor="rgba(255, 215, 0, 1)"
          fillColor="rgba(255, 215, 0, 0.1)"
        />
        <Chart.Line
          fillPositionedParent
          data={psiData}
          rangeX={[0, Math.max(psiData.length - 1, 1)]}
          rangeY={[0, 1500]}
          strokeColor="rgba(255, 250, 250, 1)"
          fillColor="rgba(255, 250, 250, 0.1)"
        />
        <Chart.Line
          fillPositionedParent
          data={tempInputData}
          rangeX={[0, Math.max(tempInputData.length - 1, 1)]}
          rangeY={[-273.15, 1227]}
          strokeColor="rgba(127, 179, 255, 1)"
          fillColor="rgba(127, 179, 255, 0.1)"
        />
        <Chart.Line
          fillPositionedParent
          data={tempOutputdata}
          rangeX={[0, Math.max(tempOutputdata.length - 1, 1)]}
          rangeY={[-273.15, 1227]}
          strokeColor="rgba(255, 0, 0, 1)"
          fillColor="rgba(255, 0, 0, 0.1)"
        />
      </Section>
    </>
  );
};
