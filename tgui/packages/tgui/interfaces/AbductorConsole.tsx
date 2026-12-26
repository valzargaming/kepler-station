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
import { GenericUplink } from './Uplink';

type AbductorConsoleData = {
  experiment?: BooleanLike;
  points?: number;
  credits?: number;
  pad?: BooleanLike;
  gizmo?: BooleanLike;
  vest?: BooleanLike;
  vest_mode?: number;
  vest_lock?: BooleanLike;
};

export const AbductorConsole = () => {
  const [tab, setTab] = useSharedState<number>('tab', 1);

  return (
    <Window theme="abductor" width={600} height={532}>
      <Window.Content scrollable>
        <Tabs>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 1}
            onClick={() => setTab(1)}
          >
            Abductsoft 3000
          </Tabs.Tab>
          <Tabs.Tab
            icon="list"
            lineHeight="23px"
            selected={tab === 2}
            onClick={() => setTab(2)}
          >
            Mission Settings
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && <Abductsoft />}
        {tab === 2 && (
          <>
            <EmergencyTeleporter />
            <VestSettings />
          </>
        )}
      </Window.Content>
    </Window>
  );
};

const Abductsoft = () => {
  const { data } = useBackend<AbductorConsoleData>();
  const { experiment, points = 0, credits = 0 } = data;

  if (!experiment) {
    return <NoticeBox danger>No Experiment Machine Detected</NoticeBox>;
  }

  return (
    <>
      <Section>
        <LabeledList>
          <LabeledList.Item label="Collected Samples">
            {points}
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <GenericUplink currencyAmount={credits} currencySymbol="Credits" />
    </>
  );
};

const EmergencyTeleporter = () => {
  const { act, data } = useBackend<AbductorConsoleData>();
  const { pad, gizmo } = data;

  if (!pad) {
    return <NoticeBox danger>No Telepad Detected</NoticeBox>;
  }

  return (
    <Section
      title="Emergency Teleport"
      buttons={
        <Button
          icon="exclamation-circle"
          color="bad"
          onClick={() => act('teleporter_send')}
        >
          Activate
        </Button>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Mark Retrieval">
          <Button
            icon={gizmo ? 'user-plus' : 'user-slash'}
            disabled={!gizmo}
            onClick={() => act('teleporter_retrieve')}
          >
            {gizmo ? 'Retrieve' : 'No Mark'}
          </Button>
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const VestSettings = () => {
  const { act, data } = useBackend<AbductorConsoleData>();
  const { vest, vest_mode, vest_lock } = data;

  if (!vest) {
    return <NoticeBox danger>No Agent Vest Detected</NoticeBox>;
  }

  return (
    <Section
      title="Agent Vest Settings"
      buttons={
        <Button
          icon={vest_lock ? 'lock' : 'unlock'}
          onClick={() => act('toggle_vest')}
        >
          {vest_lock ? 'Locked' : 'Unlocked'}
        </Button>
      }
    >
      <LabeledList>
        <LabeledList.Item label="Mode">
          <Button
            icon={vest_mode === 1 ? 'eye-slash' : 'fist-raised'}
            onClick={() => act('flip_vest')}
          >
            {vest_mode === 1 ? 'Stealth' : 'Combat'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Disguise">
          <Button icon="user-secret" onClick={() => act('select_disguise')}>
            Select
          </Button>
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};
