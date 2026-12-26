import {
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type CellLine = {
  type?: string;
  name?: string;
  desc: string;
  growth_rate: number;
  suspectibility: number;
  requireds: string;
  supplementaries: string;
  suppressives: string;
};

type Virus = {
  type?: string;
  name?: string;
  desc: string;
};

type MicroscopeData = {
  has_dish?: BooleanLike;
  cell_lines?: CellLine[];
  viruses?: Virus[];
};

export const Microscope = () => {
  const { act, data } = useBackend<MicroscopeData>();
  const [tab, setTab] = useSharedState<number>('tab', 1);
  const { has_dish } = data;
  const cellLines = Array.isArray(data.cell_lines) ? data.cell_lines : [];
  const viruses = Array.isArray(data.viruses) ? data.viruses : [];

  return (
    <Window>
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Dish Sample">
              <Button
                icon="eject"
                disabled={!has_dish}
                onClick={() => act('eject_petridish')}
              >
                Eject
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Tabs>
          <Tabs.Tab
            icon="microscope"
            lineHeight="23px"
            selected={tab === 1}
            onClick={() => setTab(1)}
          >
            Micro-Organisms ({cellLines.length})
          </Tabs.Tab>
          <Tabs.Tab
            icon="microscope"
            lineHeight="23px"
            selected={tab === 2}
            onClick={() => setTab(2)}
          >
            Viruses ({viruses.length})
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && <Organisms cellLines={cellLines} />}
        {tab === 2 && <Viruses viruses={viruses} />}
      </Window.Content>
    </Window>
  );
};

const Organisms = ({ cellLines }: { cellLines: CellLine[] }) => {
  if (!cellLines.length) {
    return <NoticeBox>No micro-organisms found</NoticeBox>;
  }

  return (
    <>
      {cellLines.map((cellLine, index) => (
        <Section
          key={`${cellLine.name || cellLine.desc}-${index}`}
          title={cellLine.desc}
        >
          <LabeledList>
            <LabeledList.Item label="Growth Rate">
              {cellLine.growth_rate}
            </LabeledList.Item>
            <LabeledList.Item label="Virus Suspectibility">
              {cellLine.suspectibility}
            </LabeledList.Item>
            <LabeledList.Item label="Required Reagents">
              {cellLine.requireds}
            </LabeledList.Item>
            <LabeledList.Item label="Supplementary Reagents">
              {cellLine.supplementaries}
            </LabeledList.Item>
            <LabeledList.Item label="Suppresive reagents">
              {cellLine.suppressives}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      ))}
    </>
  );
};

const Viruses = ({ viruses }: { viruses: Virus[] }) => {
  if (!viruses.length) {
    return <NoticeBox>No viruses found</NoticeBox>;
  }

  return (
    <>
      {viruses.map((virus, index) => (
        <Section
          key={`${virus.name || virus.desc}-${index}`}
          title={virus.desc}
        />
      ))}
    </>
  );
};
