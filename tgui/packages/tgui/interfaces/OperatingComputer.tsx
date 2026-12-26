import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
  Tabs,
} from 'tgui-core/components';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type DamageKey = 'bruteLoss' | 'fireLoss' | 'toxLoss' | 'oxyLoss';

type OperatingPatient = {
  stat: string;
  statstate: string;
  blood_type: string;
  health: number;
  maxHealth: number;
  minHealth: number;
  bruteLoss: number;
  fireLoss: number;
  toxLoss: number;
  oxyLoss: number;
};

type ActiveProcedure = {
  name: string;
  next_step: string;
  chems_needed?: string | null;
  alternative_step?: string | null;
  alt_chems_needed?: string | null;
};

type SurgeryEntry = {
  name: string;
  desc: string;
};

type OperatingComputerData = {
  table?: string | null;
  patient?: OperatingPatient | null;
  procedures?: ActiveProcedure[];
  surgeries?: SurgeryEntry[];
};

const damageTypes: { label: string; type: DamageKey }[] = [
  {
    label: 'Brute',
    type: 'bruteLoss',
  },
  {
    label: 'Burn',
    type: 'fireLoss',
  },
  {
    label: 'Toxin',
    type: 'toxLoss',
  },
  {
    label: 'Respiratory',
    type: 'oxyLoss',
  },
];

export const OperatingComputer = () => {
  const [tab, setTab] = useSharedState<number>('tab', 1);

  return (
    <Window width={350} height={470}>
      <Window.Content scrollable>
        <Tabs>
          <Tabs.Tab selected={tab === 1} onClick={() => setTab(1)}>
            Patient State
          </Tabs.Tab>
          <Tabs.Tab selected={tab === 2} onClick={() => setTab(2)}>
            Surgery Procedures
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && <PatientStateView />}
        {tab === 2 && <SurgeryProceduresView />}
      </Window.Content>
    </Window>
  );
};

const PatientStateView = () => {
  const { data } = useBackend<OperatingComputerData>();
  const { table, patient } = data;
  const procedures = data.procedures || [];

  if (!table) {
    return <NoticeBox>No Table Detected</NoticeBox>;
  }

  const maxHealth = patient?.maxHealth || 1;

  return (
    <>
      <Section title="Patient State">
        {patient ? (
          <LabeledList>
            <LabeledList.Item label="State" color={patient.statstate}>
              {patient.stat}
            </LabeledList.Item>
            <LabeledList.Item label="Blood Type">
              {patient.blood_type}
            </LabeledList.Item>
            <LabeledList.Item label="Health">
              <ProgressBar
                value={patient.health}
                minValue={patient.minHealth}
                maxValue={maxHealth}
                color={patient.health >= 0 ? 'good' : 'average'}
              >
                <AnimatedNumber value={patient.health} />
              </ProgressBar>
            </LabeledList.Item>
            {damageTypes.map((type) => (
              <LabeledList.Item key={type.type} label={type.label}>
                <ProgressBar
                  value={(patient[type.type] ?? 0) / maxHealth}
                  color="bad"
                >
                  <AnimatedNumber value={patient[type.type] ?? 0} />
                </ProgressBar>
              </LabeledList.Item>
            ))}
          </LabeledList>
        ) : (
          'No Patient Detected'
        )}
      </Section>
      {procedures.length === 0 && <Section>No Active Procedures</Section>}
      {procedures.map((procedure) => (
        <Section key={procedure.name} title={procedure.name}>
          <LabeledList>
            <LabeledList.Item label="Next Step">
              {procedure.next_step}
              {!!procedure.chems_needed && (
                <Box>
                  <b>Required Chemicals:</b>
                  <br />
                  {procedure.chems_needed}
                </Box>
              )}
            </LabeledList.Item>
            {!!procedure.alternative_step && (
              <LabeledList.Item label="Alternative Step">
                {procedure.alternative_step}
                {!!procedure.alt_chems_needed && (
                  <Box>
                    <b>Required Chemicals:</b>
                    <br />
                    {procedure.alt_chems_needed}
                  </Box>
                )}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      ))}
    </>
  );
};

const SurgeryProceduresView = () => {
  const { act, data } = useBackend<OperatingComputerData>();
  const surgeries = data.surgeries || [];

  return (
    <Section title="Advanced Surgery Procedures">
      <Button icon="download" onClick={() => act('sync')}>
        Sync Research Database
      </Button>
      {surgeries.map((surgery) => (
        <Section title={surgery.name} key={surgery.name}>
          {surgery.desc}
        </Section>
      ))}
    </Section>
  );
};
