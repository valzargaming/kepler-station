import { Button, LabeledList, NoticeBox, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type StoredSheet = {
  type: string;
  name: string;
  amount: number;
};

type StackingConsoleData = {
  machine: BooleanLike;
  stacking_amount?: number | null;
  contents?: StoredSheet[];
};

export const StackingConsole = () => {
  const { data } = useBackend<StackingConsoleData>();
  const { machine } = data;

  return (
    <Window width={320} height={340}>
      <Window.Content scrollable>
        {!machine ? (
          <NoticeBox>No connected stacking machine</NoticeBox>
        ) : (
          <StackingConsoleContent />
        )}
      </Window.Content>
    </Window>
  );
};

export const StackingConsoleContent = () => {
  const { act, data } = useBackend<StackingConsoleData>();
  const { stacking_amount, contents = [] } = data;

  return (
    <>
      <Section>
        <LabeledList>
          <LabeledList.Item label="Stacking Amount">
            {stacking_amount || 'Unknown'}
          </LabeledList.Item>
        </LabeledList>
      </Section>
      <Section title="Stored Materials">
        {contents.length === 0 ? (
          <NoticeBox>No stored materials</NoticeBox>
        ) : (
          <LabeledList>
            {contents.map((sheet) => (
              <LabeledList.Item
                key={sheet.type}
                label={sheet.name}
                buttons={
                  <Button
                    icon="eject"
                    onClick={() =>
                      act('release', {
                        type: sheet.type,
                      })
                    }
                  >
                    Release
                  </Button>
                }
              >
                {sheet.amount || 'Unknown'}
              </LabeledList.Item>
            ))}
          </LabeledList>
        )}
      </Section>
    </>
  );
};
