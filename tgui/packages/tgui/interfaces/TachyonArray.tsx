import {
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type TachyonRecord = {
  name: string;
  timestamp: string;
  coordinates: string;
  displacement: number;
  factual_epicenter_radius: number;
  factual_outer_radius: number;
  factual_shockwave_radius: number;
  theory_epicenter_radius?: number | null;
  theory_outer_radius?: number | null;
  theory_shockwave_radius?: number | null;
  ref: string;
};

type TachyonArrayData = {
  records?: TachyonRecord[];
};

export const TachyonArray = () => {
  const { data } = useBackend<TachyonArrayData>();
  const { records = [] } = data;

  return (
    <Window width={500} height={225}>
      <Window.Content scrollable>
        {!records.length ? (
          <NoticeBox>No Records</NoticeBox>
        ) : (
          <TachyonArrayContent />
        )}
      </Window.Content>
    </Window>
  );
};

export const TachyonArrayContent = () => {
  const { act, data } = useBackend<TachyonArrayData>();
  const { records = [] } = data;
  const [activeRecordName, setActiveRecordName] = useSharedState<
    string | undefined
  >('record', records[0]?.name);
  const activeRecord = records.find(
    (record) => record.name === activeRecordName,
  );

  return (
    <Section>
      <Stack>
        <Stack.Item>
          <Tabs vertical>
            {records.map((record) => (
              <Tabs.Tab
                icon="file"
                key={record.ref}
                selected={record.name === activeRecordName}
                onClick={() => setActiveRecordName(record.name)}
              >
                {record.name}
              </Tabs.Tab>
            ))}
          </Tabs>
        </Stack.Item>
        {activeRecord ? (
          <Stack.Item grow>
            <Section
              title={activeRecord.name}
              buttons={
                <>
                  <Button.Confirm
                    icon="trash"
                    color="bad"
                    onClick={() =>
                      act('delete_record', {
                        ref: activeRecord.ref,
                      })
                    }
                  >
                    Delete
                  </Button.Confirm>
                  <Button
                    icon="print"
                    onClick={() =>
                      act('print_record', {
                        ref: activeRecord.ref,
                      })
                    }
                  >
                    Print
                  </Button>
                </>
              }
            >
              <LabeledList>
                <LabeledList.Item label="Timestamp">
                  {activeRecord.timestamp}
                </LabeledList.Item>
                <LabeledList.Item label="Coordinates">
                  {activeRecord.coordinates}
                </LabeledList.Item>
                <LabeledList.Item label="Displacement">
                  {`${activeRecord.displacement} seconds`}
                </LabeledList.Item>
                <LabeledList.Item label="Epicenter Radius">
                  {activeRecord.factual_epicenter_radius}
                  {!!activeRecord.theory_epicenter_radius &&
                    ` (Theoretical: ${activeRecord.theory_epicenter_radius})`}
                </LabeledList.Item>
                <LabeledList.Item label="Outer Radius">
                  {activeRecord.factual_outer_radius}
                  {!!activeRecord.theory_outer_radius &&
                    ` (Theoretical: ${activeRecord.theory_outer_radius})`}
                </LabeledList.Item>
                <LabeledList.Item label="Shockwave Radius">
                  {activeRecord.factual_shockwave_radius}
                  {!!activeRecord.theory_shockwave_radius &&
                    ` (Theoretical: ${activeRecord.theory_shockwave_radius})`}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          </Stack.Item>
        ) : (
          <Stack.Item grow basis={0}>
            <NoticeBox>No Record Selected</NoticeBox>
          </Stack.Item>
        )}
      </Stack>
    </Section>
  );
};
