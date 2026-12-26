import {
  Button,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type NaniteDiskInfo = {
  name?: string;
  desc?: string;
};

type NaniteProgramDesign = {
  id: string;
  name: string;
  desc: string;
};

type NaniteProgramHubData = {
  detail_view: BooleanLike;
  disk?: NaniteDiskInfo | never[] | null;
  has_disk: BooleanLike;
  has_program?: BooleanLike;
  // ui_static_data
  programs?: Record<string, NaniteProgramDesign[]> | never[] | null;
};

const formatCategoryLabel = (category: string) =>
  category.replace(/[ _]Nanites$/, '');

export const NaniteProgramHub = () => {
  const { act, data } = useBackend<NaniteProgramHubData>();
  const { detail_view, has_disk, has_program } = data;
  const disk = data.disk && !Array.isArray(data.disk) ? data.disk : null;
  const programs =
    data.programs && !Array.isArray(data.programs) ? data.programs : null;
  const categories = programs ? Object.keys(programs) : [];

  const [selectedCategory, setSelectedCategory] = useSharedState<string | null>(
    'category',
    null,
  );
  const activeCategory =
    selectedCategory && programs?.[selectedCategory]
      ? selectedCategory
      : (categories[0] ?? null);
  const programsInCategory =
    (activeCategory && programs?.[activeCategory]) || [];

  return (
    <Window width={500} height={700}>
      <Window.Content scrollable>
        <Section
          title="Program Disk"
          buttons={
            <>
              <Button
                icon="eject"
                disabled={!has_disk}
                onClick={() => act('eject')}
              >
                Eject
              </Button>
              <Button
                icon="minus-circle"
                disabled={!has_disk || !has_program}
                onClick={() => act('clear')}
              >
                Delete Program
              </Button>
            </>
          }
        >
          {has_disk ? (
            has_program && disk ? (
              <LabeledList>
                <LabeledList.Item label="Program Name">
                  {disk.name}
                </LabeledList.Item>
                <LabeledList.Item label="Description">
                  {disk.desc}
                </LabeledList.Item>
              </LabeledList>
            ) : (
              <NoticeBox>No Program Installed</NoticeBox>
            )
          ) : (
            <NoticeBox>Insert Disk</NoticeBox>
          )}
        </Section>
        <Section
          title="Programs"
          buttons={
            <>
              <Button
                icon={detail_view ? 'info' : 'list'}
                onClick={() => act('toggle_details')}
              >
                {detail_view ? 'Detailed' : 'Compact'}
              </Button>
              <Button icon="sync" onClick={() => act('refresh')}>
                Sync Research
              </Button>
            </>
          }
        >
          {programs && categories.length > 0 ? (
            <Stack>
              <Stack.Item minWidth="110px">
                <Tabs vertical>
                  {categories.map((category) => (
                    <Tabs.Tab
                      key={category}
                      selected={category === activeCategory}
                      onClick={() => setSelectedCategory(category)}
                    >
                      {formatCategoryLabel(category)}
                    </Tabs.Tab>
                  ))}
                </Tabs>
              </Stack.Item>
              <Stack.Item grow basis={0}>
                {detail_view ? (
                  programsInCategory.map((program) => (
                    <Section
                      key={program.id}
                      title={program.name}
                      buttons={
                        <Button
                          icon="download"
                          disabled={!has_disk}
                          onClick={() =>
                            act('download', {
                              program_id: program.id,
                            })
                          }
                        >
                          Download
                        </Button>
                      }
                    >
                      {program.desc}
                    </Section>
                  ))
                ) : (
                  <LabeledList>
                    {programsInCategory.map((program) => (
                      <LabeledList.Item
                        key={program.id}
                        label={program.name}
                        buttons={
                          <Button
                            icon="download"
                            disabled={!has_disk}
                            onClick={() =>
                              act('download', {
                                program_id: program.id,
                              })
                            }
                          >
                            Download
                          </Button>
                        }
                      />
                    ))}
                  </LabeledList>
                )}
              </Stack.Item>
            </Stack>
          ) : (
            <NoticeBox>No nanite programs are currently researched.</NoticeBox>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
