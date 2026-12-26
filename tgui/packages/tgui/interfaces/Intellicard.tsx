import {
  BlockQuote,
  Button,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type IntellicardData = {
  name?: string;
  isDead?: BooleanLike;
  isBraindead?: BooleanLike;
  health?: number;
  wireless?: BooleanLike;
  radio?: BooleanLike;
  wiping?: BooleanLike;
  laws?: string[];
};

export const Intellicard = () => {
  const { act, data } = useBackend<IntellicardData>();
  const {
    name,
    isDead,
    isBraindead,
    health = 0,
    wireless,
    radio,
    wiping,
    laws = [],
  } = data;
  const offline = Boolean(isDead || isBraindead);

  return (
    <Window width={500} height={500}>
      <Window.Content scrollable>
        <Section
          title={name || 'Empty Card'}
          buttons={
            !!name && (
              <Button
                icon="trash"
                disabled={isDead}
                onClick={() => act('wipe')}
              >
                {wiping ? 'Stop Wiping' : 'Wipe'}
              </Button>
            )
          }
        >
          {!!name && (
            <LabeledList>
              <LabeledList.Item label="Status" color={offline ? 'bad' : 'good'}>
                {offline ? 'Offline' : 'Operational'}
              </LabeledList.Item>
              <LabeledList.Item label="Software Integrity">
                <ProgressBar
                  value={health}
                  minValue={0}
                  maxValue={100}
                  ranges={{
                    good: [70, Infinity],
                    average: [50, 70],
                    bad: [-Infinity, 50],
                  }}
                />
              </LabeledList.Item>
              <LabeledList.Item label="Settings">
                <Button
                  icon="signal"
                  selected={wireless}
                  onClick={() => act('wireless')}
                >
                  Wireless Activity
                </Button>
                <Button
                  icon="microphone"
                  selected={radio}
                  onClick={() => act('radio')}
                >
                  Subspace Radio
                </Button>
              </LabeledList.Item>
              <LabeledList.Item label="Laws">
                {laws.map((law, index) => (
                  <BlockQuote key={`${index}-${law}`}>{law}</BlockQuote>
                ))}
              </LabeledList.Item>
            </LabeledList>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
