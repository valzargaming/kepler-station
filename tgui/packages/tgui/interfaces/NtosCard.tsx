import { useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NtosWindow } from '../layouts';

type AccessEntry = {
  desc: string;
  ref: number;
};

type AccessRegion = {
  name: string;
  regid: number;
  accesses?: AccessEntry[];
};

type JobEntry = {
  display_name: string;
  job: string;
};

type NtosCardData = {
  authenticated?: BooleanLike;
  minor?: BooleanLike;
  regions?: AccessRegion[];
  access_on_card?: number[];
  jobs?: Record<string, JobEntry[]> | never[];
  id_rank?: string;
  id_owner?: string;
  has_id?: BooleanLike;
  have_printer?: BooleanLike;
  have_id_slot?: BooleanLike;
  id_name?: string;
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

type CardAccessListProps = {
  regions: AccessRegion[];
  selectedList: number[];
  minor?: BooleanLike;
  onAccessMod: (ref: number) => void;
  onGrantAll: () => void;
  onDenyAll: () => void;
  onGrantRegion: (regid: number) => void;
  onDenyRegion: (regid: number) => void;
};

const CardAccessList = ({
  regions,
  selectedList,
  minor,
  onAccessMod,
  onGrantAll,
  onDenyAll,
  onGrantRegion,
  onDenyRegion,
}: CardAccessListProps) => {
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
          <Button
            icon="check-double"
            color="good"
            disabled={Boolean(minor)}
            onClick={onGrantAll}
          >
            Grant All
          </Button>
          <Button
            icon="undo"
            color="bad"
            disabled={Boolean(minor)}
            onClick={onDenyAll}
          >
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

export const NtosCard = () => {
  return (
    <NtosWindow width={450} height={520}>
      <NtosWindow.Content scrollable>
        <NtosCardContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};

export const NtosCardContent = () => {
  const { act, data } = useBackend<NtosCardData>();
  const [tab, setTab] = useState(1);
  const {
    authenticated,
    minor,
    id_rank,
    id_owner,
    has_id,
    have_printer,
    have_id_slot,
    id_name = '-----',
  } = data;
  const regions = Array.isArray(data.regions) ? data.regions : [];
  const accessOnCard = Array.isArray(data.access_on_card)
    ? data.access_on_card
    : [];
  const jobs = data.jobs && !Array.isArray(data.jobs) ? data.jobs : {};
  const departmentNames = Object.keys(jobs);
  const [selectedDepartment, setSelectedDepartment] = useState<
    string | undefined
  >(departmentNames[0]);

  if (!have_id_slot) {
    return (
      <NoticeBox>
        This program requires an ID slot in order to function
      </NoticeBox>
    );
  }

  const activeDepartment =
    selectedDepartment && jobs[selectedDepartment]
      ? selectedDepartment
      : departmentNames[0];
  const departmentJobs = activeDepartment ? jobs[activeDepartment] || [] : [];

  return (
    <>
      <Section
        title={
          has_id && authenticated ? (
            <Input
              value={id_owner ?? ''}
              width="250px"
              onChange={(value) =>
                act('PRG_edit', {
                  name: value,
                })
              }
            />
          ) : (
            id_owner || 'No Card Inserted'
          )
        }
        buttons={
          <>
            <Button
              icon="print"
              disabled={!have_printer || !has_id}
              onClick={() => act('PRG_print')}
            >
              Print
            </Button>
            <Button
              icon={authenticated ? 'sign-out-alt' : 'sign-in-alt'}
              color={authenticated ? 'bad' : 'good'}
              onClick={() =>
                act(authenticated ? 'PRG_logout' : 'PRG_authenticate')
              }
            >
              {authenticated ? 'Log Out' : 'Log In'}
            </Button>
          </>
        }
      >
        <Button fluid icon="eject" onClick={() => act('PRG_eject')}>
          {id_name}
        </Button>
      </Section>
      {!!has_id && !!authenticated && (
        <Box>
          <Tabs>
            <Tabs.Tab selected={tab === 1} onClick={() => setTab(1)}>
              Access
            </Tabs.Tab>
            <Tabs.Tab selected={tab === 2} onClick={() => setTab(2)}>
              Jobs
            </Tabs.Tab>
          </Tabs>
          {tab === 1 && (
            <CardAccessList
              regions={regions}
              selectedList={accessOnCard}
              minor={minor}
              onAccessMod={(ref) =>
                act('PRG_access', {
                  access_target: ref,
                })
              }
              onGrantAll={() => act('PRG_grantall')}
              onDenyAll={() => act('PRG_denyall')}
              onGrantRegion={(regid) =>
                act('PRG_grantregion', {
                  region: regid,
                })
              }
              onDenyRegion={(regid) =>
                act('PRG_denyregion', {
                  region: regid,
                })
              }
            />
          )}
          {tab === 2 && (
            <Section
              title={id_rank}
              buttons={
                <Button.Confirm
                  icon="exclamation-triangle"
                  color="bad"
                  onClick={() => act('PRG_terminate')}
                >
                  Terminate
                </Button.Confirm>
              }
            >
              <Button.Input
                fluid
                buttonText="Custom..."
                mb={1}
                onCommit={(value) =>
                  act('PRG_assign', {
                    assign_target: 'Custom',
                    custom_name: value,
                  })
                }
              />
              <Stack>
                <Stack.Item>
                  <Tabs vertical>
                    {departmentNames.map((department) => (
                      <Tabs.Tab
                        key={department}
                        selected={department === activeDepartment}
                        onClick={() => setSelectedDepartment(department)}
                      >
                        {department}
                      </Tabs.Tab>
                    ))}
                  </Tabs>
                </Stack.Item>
                <Stack.Item grow>
                  {departmentJobs.map((job) => (
                    <Button
                      fluid
                      key={job.job}
                      onClick={() =>
                        act('PRG_assign', {
                          assign_target: job.job,
                        })
                      }
                    >
                      {job.display_name}
                    </Button>
                  ))}
                </Stack.Item>
              </Stack>
            </Section>
          )}
        </Box>
      )}
    </>
  );
};
