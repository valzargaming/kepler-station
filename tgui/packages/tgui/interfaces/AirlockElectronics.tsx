import { useState } from 'react';
import {
  Button,
  Input,
  LabeledList,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AccessEntry = {
  desc: string;
  ref: number;
};

type AccessRegion = {
  name: string;
  regid: number;
  accesses?: AccessEntry[];
};

type AirlockElectronicsData = {
  regions?: AccessRegion[];
  accesses?: number[];
  oneAccess: BooleanLike;
  unres_direction?: number;
  passedName?: string | null;
  passedCycleId?: string | null;
};

const ACCESS_DIFF_MAP = {
  0: {
    icon: 'times-circle',
    color: 'bad',
  },
  1: {
    icon: 'stop-circle',
    color: undefined,
  },
  2: {
    icon: 'check-circle',
    color: 'good',
  },
} as const;

const checkAccessIcon = (
  entries: AccessEntry[],
  selectedList: number[],
): 0 | 1 | 2 => {
  let oneAccess = false;
  let oneInaccess = false;
  for (const element of entries) {
    if (selectedList.includes(element.ref)) {
      oneAccess = true;
    } else {
      oneInaccess = true;
    }
  }
  if (!oneAccess && oneInaccess) {
    return 0;
  }
  if (oneAccess && oneInaccess) {
    return 1;
  }
  return 2;
};

type AirlockAccessListProps = {
  regions: AccessRegion[];
  selectedList: number[];
  onAccessMod: (ref: number) => void;
  onGrantAll: () => void;
  onDenyAll: () => void;
  onGrantRegion: (regid: number) => void;
  onDenyRegion: (regid: number) => void;
};

const AirlockAccessList = ({
  regions,
  selectedList,
  onAccessMod,
  onGrantAll,
  onDenyAll,
  onGrantRegion,
  onDenyRegion,
}: AirlockAccessListProps) => {
  const [selectedAccessName, setSelectedAccessName] = useState<
    string | undefined
  >(regions[0]?.name);

  const selectedAccess =
    regions.find((region) => region.name === selectedAccessName) ?? regions[0];
  const selectedAccessEntries = [...(selectedAccess?.accesses || [])].sort(
    (a, b) => a.desc.localeCompare(b.desc),
  );

  return (
    <Section
      title="Access"
      buttons={
        <>
          <Button icon="check-double" color="good" onClick={onGrantAll}>
            Grant All
          </Button>
          <Button icon="undo" color="bad" onClick={onDenyAll}>
            Deny All
          </Button>
        </>
      }
    >
      <Stack>
        <Stack.Item>
          <Tabs vertical>
            {regions.map((region) => {
              const entries = region.accesses || [];
              const status =
                ACCESS_DIFF_MAP[checkAccessIcon(entries, selectedList)];
              return (
                <Tabs.Tab
                  key={region.regid}
                  color={status.color}
                  icon={status.icon}
                  selected={region.name === selectedAccess?.name}
                  onClick={() => setSelectedAccessName(region.name)}
                >
                  {region.name}
                </Tabs.Tab>
              );
            })}
          </Tabs>
        </Stack.Item>
        <Stack.Item grow>
          {selectedAccess && (
            <>
              <Stack mb={1}>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="check"
                    color="good"
                    onClick={() => onGrantRegion(selectedAccess.regid)}
                  >
                    Grant Region
                  </Button>
                </Stack.Item>
                <Stack.Item grow>
                  <Button
                    fluid
                    icon="times"
                    color="bad"
                    onClick={() => onDenyRegion(selectedAccess.regid)}
                  >
                    Deny Region
                  </Button>
                </Stack.Item>
              </Stack>
              {selectedAccessEntries.map((entry) => (
                <Button.Checkbox
                  fluid
                  key={entry.ref}
                  checked={selectedList.includes(entry.ref)}
                  onClick={() => onAccessMod(entry.ref)}
                >
                  {entry.desc}
                </Button.Checkbox>
              ))}
            </>
          )}
        </Stack.Item>
      </Stack>
    </Section>
  );
};

export const AirlockElectronics = () => {
  const { act, data } = useBackend<AirlockElectronicsData>();
  const { oneAccess, passedName, passedCycleId } = data;
  const unresDirection = data.unres_direction ?? 0;
  const regions = data.regions || [];
  const accesses = data.accesses || [];

  return (
    <Window width={420} height={485}>
      <Window.Content scrollable>
        <Section title="Main">
          <LabeledList>
            <LabeledList.Item label="Access Required">
              <Button
                icon={oneAccess ? 'unlock' : 'lock'}
                onClick={() => act('one_access')}
              >
                {oneAccess ? 'One' : 'All'}
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Unrestricted Access">
              <Button
                icon={unresDirection & 1 ? 'check-square-o' : 'square-o'}
                selected={unresDirection & 1}
                onClick={() =>
                  act('direc_set', {
                    unres_direction: '1',
                  })
                }
              >
                North
              </Button>
              <Button
                icon={unresDirection & 2 ? 'check-square-o' : 'square-o'}
                selected={unresDirection & 2}
                onClick={() =>
                  act('direc_set', {
                    unres_direction: '2',
                  })
                }
              >
                South
              </Button>
              <Button
                icon={unresDirection & 4 ? 'check-square-o' : 'square-o'}
                selected={unresDirection & 4}
                onClick={() =>
                  act('direc_set', {
                    unres_direction: '4',
                  })
                }
              >
                East
              </Button>
              <Button
                icon={unresDirection & 8 ? 'check-square-o' : 'square-o'}
                selected={unresDirection & 8}
                onClick={() =>
                  act('direc_set', {
                    unres_direction: '8',
                  })
                }
              >
                West
              </Button>
            </LabeledList.Item>
            <LabeledList.Item label="Airlock Name">
              <Input
                fluid
                maxLength={30}
                value={passedName ?? ''}
                onChange={(value) =>
                  act('passedName', {
                    passedName: value,
                  })
                }
              />
            </LabeledList.Item>
            <LabeledList.Item label="Cycling Id">
              <Input
                fluid
                maxLength={30}
                value={passedCycleId ?? ''}
                onChange={(value) =>
                  act('passedCycleId', {
                    passedCycleId: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <AirlockAccessList
          regions={regions}
          selectedList={accesses}
          onAccessMod={(ref) =>
            act('set', {
              access: ref,
            })
          }
          onGrantAll={() => act('grant_all')}
          onDenyAll={() => act('clear_all')}
          onGrantRegion={(regid) =>
            act('grant_region', {
              region: regid,
            })
          }
          onDenyRegion={(regid) =>
            act('deny_region', {
              region: regid,
            })
          }
        />
      </Window.Content>
    </Window>
  );
};
