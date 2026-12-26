import { useState } from 'react';
import {
  Button,
  Flex,
  LabeledList,
  Section,
  Table,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ShuttleStatusEntry = {
  name: string;
  id: string;
  timer?: number | BooleanLike;
  timeleft?: string;
  can_fast_travel?: BooleanLike;
  can_fly?: BooleanLike;
  mode?: string;
  status?: string;
};

type ShuttleTemplate = {
  name: string;
  shuttle_id: string;
  port_id: string;
  description?: string | null;
  admin_notes?: string | null;
};

type ShuttleTemplateGroup = {
  port_id: string;
  templates?: ShuttleTemplate[];
};

type ShuttleManipulatorData = {
  tabs?: string[];
  templates?: Record<string, ShuttleTemplateGroup> | [] | null;
  templates_tabs?: string[];
  selected?: ShuttleTemplate | [] | null;
  existing_shuttle?: ShuttleStatusEntry | [] | null;
  shuttles?: ShuttleStatusEntry[];
};

export const ShuttleManipulator = () => {
  const [tab, setTab] = useState(1);

  return (
    <Window title="Shuttle Manipulator" width={800} height={600}>
      <Window.Content scrollable>
        <Tabs>
          <Tabs.Tab selected={tab === 1} onClick={() => setTab(1)}>
            Status
          </Tabs.Tab>
          <Tabs.Tab selected={tab === 2} onClick={() => setTab(2)}>
            Templates
          </Tabs.Tab>
          <Tabs.Tab selected={tab === 3} onClick={() => setTab(3)}>
            Modification
          </Tabs.Tab>
        </Tabs>
        {tab === 1 && <ShuttleManipulatorStatus />}
        {tab === 2 && <ShuttleManipulatorTemplates />}
        {tab === 3 && <ShuttleManipulatorModification />}
      </Window.Content>
    </Window>
  );
};

export const ShuttleManipulatorStatus = () => {
  const { act, data } = useBackend<ShuttleManipulatorData>();
  const shuttles = Array.isArray(data.shuttles) ? data.shuttles : [];

  return (
    <Section>
      <Table>
        {shuttles.map((shuttle) => (
          <Table.Row key={shuttle.id}>
            <Table.Cell>
              <Button
                onClick={() =>
                  act('jump_to', {
                    type: 'mobile',
                    id: shuttle.id,
                  })
                }
              >
                JMP
              </Button>
            </Table.Cell>
            <Table.Cell>
              <Button
                disabled={!shuttle.can_fly}
                onClick={() =>
                  act('fly', {
                    id: shuttle.id,
                  })
                }
              >
                Fly
              </Button>
            </Table.Cell>
            <Table.Cell>{shuttle.name}</Table.Cell>
            <Table.Cell>{shuttle.id}</Table.Cell>
            <Table.Cell>{shuttle.status}</Table.Cell>
            <Table.Cell>
              {shuttle.mode}
              {!!shuttle.timer && (
                <>
                  ({shuttle.timeleft})
                  <Button
                    disabled={!shuttle.can_fast_travel}
                    onClick={() =>
                      act('fast_travel', {
                        id: shuttle.id,
                      })
                    }
                  >
                    Fast Travel
                  </Button>
                </>
              )}
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    </Section>
  );
};

export const ShuttleManipulatorTemplates = () => {
  const { act, data } = useBackend<ShuttleManipulatorData>();
  const templateObject: Record<string, ShuttleTemplateGroup> =
    data.templates && !Array.isArray(data.templates) ? data.templates : {};
  const templateIds =
    Array.isArray(data.templates_tabs) && data.templates_tabs.length > 0
      ? data.templates_tabs.filter((id) => Boolean(templateObject[id]))
      : Object.keys(templateObject);
  const selected =
    data.selected && !Array.isArray(data.selected) ? data.selected : null;
  const [selectedTemplateId, setSelectedTemplateId] = useState<
    string | undefined
  >(templateIds[0]);
  const activeTemplateId =
    selectedTemplateId && templateObject[selectedTemplateId]
      ? selectedTemplateId
      : templateIds[0];
  const rawTemplates = activeTemplateId
    ? templateObject[activeTemplateId]?.templates
    : undefined;
  const actualTemplates = Array.isArray(rawTemplates) ? rawTemplates : [];

  return (
    <Section>
      <Flex>
        <Flex.Item>
          <Tabs vertical>
            {templateIds.map((templateId) => {
              const template = templateObject[templateId];
              return (
                <Tabs.Tab
                  key={templateId}
                  selected={activeTemplateId === templateId}
                  onClick={() => setSelectedTemplateId(templateId)}
                >
                  {template.port_id}
                </Tabs.Tab>
              );
            })}
          </Tabs>
        </Flex.Item>
        <Flex.Item grow={1} basis={0}>
          {actualTemplates.map((actualTemplate) => {
            const isSelected =
              actualTemplate.shuttle_id === selected?.shuttle_id;
            return (
              <Section
                title={actualTemplate.name}
                key={actualTemplate.shuttle_id}
                buttons={
                  <Button
                    selected={isSelected}
                    onClick={() =>
                      act('select_template', {
                        shuttle_id: actualTemplate.shuttle_id,
                      })
                    }
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </Button>
                }
              >
                {(!!actualTemplate.description ||
                  !!actualTemplate.admin_notes) && (
                  <LabeledList>
                    {!!actualTemplate.description && (
                      <LabeledList.Item label="Description">
                        {actualTemplate.description}
                      </LabeledList.Item>
                    )}
                    {!!actualTemplate.admin_notes && (
                      <LabeledList.Item label="Admin Notes">
                        {actualTemplate.admin_notes}
                      </LabeledList.Item>
                    )}
                  </LabeledList>
                )}
              </Section>
            );
          })}
        </Flex.Item>
      </Flex>
    </Section>
  );
};

export const ShuttleManipulatorModification = () => {
  const { act, data } = useBackend<ShuttleManipulatorData>();
  const selected =
    data.selected && !Array.isArray(data.selected) && data.selected.shuttle_id
      ? data.selected
      : null;
  const existingShuttle =
    data.existing_shuttle && !Array.isArray(data.existing_shuttle)
      ? data.existing_shuttle
      : null;

  return (
    <Section>
      {selected ? (
        <>
          <Section title={selected.name}>
            {(!!selected.description || !!selected.admin_notes) && (
              <LabeledList>
                {!!selected.description && (
                  <LabeledList.Item label="Description">
                    {selected.description}
                  </LabeledList.Item>
                )}
                {!!selected.admin_notes && (
                  <LabeledList.Item label="Admin Notes">
                    {selected.admin_notes}
                  </LabeledList.Item>
                )}
              </LabeledList>
            )}
          </Section>
          {existingShuttle ? (
            <Section title={`Existing Shuttle: ${existingShuttle.name}`}>
              <LabeledList>
                <LabeledList.Item
                  label="Status"
                  buttons={
                    <Button
                      onClick={() =>
                        act('jump_to', {
                          type: 'mobile',
                          id: existingShuttle.id,
                        })
                      }
                    >
                      Jump To
                    </Button>
                  }
                >
                  {existingShuttle.status}
                  {!!existingShuttle.timer && <>({existingShuttle.timeleft})</>}
                </LabeledList.Item>
              </LabeledList>
            </Section>
          ) : (
            <Section title="Existing Shuttle: None" />
          )}
          <Section title="Status">
            <Button
              color="good"
              onClick={() =>
                act('load', {
                  shuttle_id: selected.shuttle_id,
                })
              }
            >
              Load
            </Button>
            <Button
              onClick={() =>
                act('preview', {
                  shuttle_id: selected.shuttle_id,
                })
              }
            >
              Preview
            </Button>
            <Button
              color="bad"
              onClick={() =>
                act('replace', {
                  shuttle_id: selected.shuttle_id,
                })
              }
            >
              Replace
            </Button>
          </Section>
        </>
      ) : (
        'No shuttle selected'
      )}
    </Section>
  );
};
