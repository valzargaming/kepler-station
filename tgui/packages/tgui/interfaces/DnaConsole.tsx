import type { MouseEvent, ReactNode } from 'react';
import {
  Box,
  Button,
  Collapsible,
  Dimmer,
  Divider,
  Dropdown,
  Icon,
  LabeledList,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';
import { capitalize } from 'tgui-core/string';

import { resolveAsset } from '../assets';
import { useBackend } from '../backend';
import { Window } from '../layouts';

// code/__DEFINES/stat.dm + code/game/machinery/computer/dna_console.dm
const SUBJECT_CONSCIOUS = 0;
const SUBJECT_SOFTER_CRIT = 1;
const SUBJECT_SOFT_CRIT = 2;
const SUBJECT_UNCONSCIOUS = 3;
// Note: STATUS_TRANSFORMING = 4 in dna_console.dm collides with HARD_CRIT = 4 in stat.dm
const SUBJECT_TRANSFORMING = 4;
const SUBJECT_DEAD = 5;

const GENES = ['A', 'T', 'C', 'G'] as const;
const GENE_COLORS: Record<string, string> = {
  A: 'green',
  T: 'green',
  G: 'blue',
  C: 'blue',
  X: 'grey',
};

const CONSOLE_MODE_STORAGE = 'storage';
const CONSOLE_MODE_SEQUENCER = 'sequencer';
const CONSOLE_MODE_ENZYMES = 'enzymes';

const STORAGE_MODE_CONSOLE = 'console';
const STORAGE_MODE_DISK = 'disk';
const STORAGE_MODE_ADVINJ = 'injector';

const STORAGE_CONS_SUBMODE_MUTATIONS = 'mutations';
const STORAGE_CONS_SUBMODE_CHROMOSOMES = 'chromosomes';
const STORAGE_DISK_SUBMODE_MUTATIONS = 'mutations';
const STORAGE_DISK_SUBMODE_ENZYMES = 'diskenzymes';

const CHROMOSOME_NEVER = 0;
const CHROMOSOME_NONE = 1;
const CHROMOSOME_USED = 2;

const MUT_NORMAL = 1;
const MUT_EXTRA = 2;

// __DEFINES/DNA.dm - Mutation "Quality"
const MUT_COLORS: Record<number, string> = {
  1: 'good',
  2: 'bad',
  4: 'average',
};

const RADIATION_STRENGTH_MAX = 15;
const RADIATION_DURATION_MAX = 30;

type MutationSource = 'occupant' | 'console' | 'disk' | 'injector';

type DnaMutation = {
  Alias: string;
  Name?: string;
  Description?: string;
  Instability?: number;
  Quality?: number;
  Source: MutationSource;
  Active?: BooleanLike;
  Discovered?: BooleanLike;
  Scrambled?: BooleanLike;
  Class?: number;
  Sequence?: string;
  DefaultSeq?: string;
  Image?: string;
  ByondRef?: string;
  Type?: string;
  CanChromo?: number;
  ValidChromos?: string;
  AppliedChromo?: string | null;
  ValidStoredChromos?: string[];
};

type DnaChromosome = {
  Name: string;
  Description: string;
  Index: number;
};

type GeneticMakeup = {
  label?: string;
  UI?: string;
  UE?: string;
  name?: string;
  blood_type?: string;
};

type AdvancedInjector = {
  name: string;
  mutations: DnaMutation[];
};

type DnaViewState = {
  consoleMode?: string;
  storageMode?: string;
  storageConsSubMode?: string;
  storageDiskSubMode?: string;
  storageChromoName?: string;
  sequencerMutation?: string;
  jokerActive?: string;
  [key: string]: string | undefined;
};

type DnaStorage = {
  occupant?: DnaMutation[] | null;
  console?: DnaMutation[] | null;
  disk?: DnaMutation[] | null;
  injector?: AdvancedInjector[] | null;
};

type DnaConsoleData = {
  view?: DnaViewState | never[];
  storage?: DnaStorage | never[];
  isScannerConnected: BooleanLike;
  scannerOpen?: BooleanLike;
  scannerLocked?: BooleanLike;
  radStrength?: number;
  radDuration?: number;
  stdDevStr?: number;
  stdDevAcc?: string;
  isViableSubject: BooleanLike;
  subjectName?: string | null;
  subjectStatus?: number | null;
  subjectHealth?: number | null;
  subjectRads?: number | null;
  subjectEnzymes?: string | null;
  isMonkey?: BooleanLike;
  subjectUNI?: string | null;
  hasDelayedAction: BooleanLike;
  isScrambleReady: BooleanLike;
  isJokerReady: BooleanLike;
  isInjectorReady: BooleanLike;
  isCrisprReady: BooleanLike;
  crisprCharges: number;
  scrambleSeconds: number;
  jokerSeconds: number;
  injectorSeconds: number;
  isPulsingRads: BooleanLike;
  radPulseSeconds: number;
  hasDisk: BooleanLike;
  diskCapacity: number;
  diskReadOnly: BooleanLike;
  diskHasMakeup: BooleanLike;
  diskMakeupBuffer?: GeneticMakeup | never[] | null;
  chromoStorage?: DnaChromosome[] | null;
  makeupCapacity?: number;
  makeupStorage?: Record<string, GeneticMakeup | null> | never[] | null;
  maxAdvInjectors: number;
};

const getViewState = (view: DnaConsoleData['view']): DnaViewState =>
  view && !Array.isArray(view) ? view : {};

const getStorage = (storage: DnaConsoleData['storage']): DnaStorage =>
  storage && !Array.isArray(storage) ? storage : {};

/**
 * Tests if two mutations are functionally the same on the basis of their
 * metadata. Useful to prevent true duplicates with identical metadata.
 */
const isSameMutation = (a: DnaMutation, b: DnaMutation) => {
  return a.Alias === b.Alias && a.AppliedChromo === b.AppliedChromo;
};

function uniqByKey<T>(items: T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = getKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

export const DnaConsole = () => {
  const { data } = useBackend<DnaConsoleData>();
  const { isPulsingRads, radPulseSeconds } = data;
  const view = getViewState(data.view);
  const consoleMode = view.consoleMode ?? CONSOLE_MODE_STORAGE;

  return (
    <Window title="DNA Console" width={539} height={710}>
      {!!isPulsingRads && (
        <Dimmer fontSize="14px" textAlign="center">
          <Icon mr={1} name="spinner" spin />
          Radiation pulse in progress...
          <Box mt={1} />
          {radPulseSeconds}s
        </Dimmer>
      )}
      <Window.Content scrollable>
        <DnaScanner />
        <DnaConsoleCommands />
        {consoleMode === CONSOLE_MODE_STORAGE && <DnaConsoleStorage />}
        {consoleMode === CONSOLE_MODE_SEQUENCER && <DnaConsoleSequencer />}
        {consoleMode === CONSOLE_MODE_ENZYMES && <DnaConsoleEnzymes />}
      </Window.Content>
    </Window>
  );
};

const DnaScanner = () => {
  return (
    <Section title="DNA Scanner" buttons={<DnaScannerButtons />}>
      <DnaScannerContent />
    </Section>
  );
};

const DnaScannerButtons = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const {
    hasDelayedAction,
    isPulsingRads,
    isScannerConnected,
    isScrambleReady,
    isViableSubject,
    scannerLocked,
    scannerOpen,
    scrambleSeconds,
  } = data;

  if (!isScannerConnected) {
    return (
      <Button onClick={() => act('connect_scanner')}>Connect Scanner</Button>
    );
  }

  return (
    <>
      {!!hasDelayedAction && (
        <Button onClick={() => act('cancel_delay')}>
          Cancel Delayed Action
        </Button>
      )}
      {!!isViableSubject && (
        <Button
          disabled={!isScrambleReady || isPulsingRads}
          onClick={() => act('scramble_dna')}
        >
          Scramble DNA
          {!isScrambleReady && ` (${scrambleSeconds}s)`}
        </Button>
      )}
      <Box inline mr={1} />
      <Button
        icon={scannerLocked ? 'lock' : 'lock-open'}
        color={scannerLocked ? 'bad' : undefined}
        disabled={scannerOpen}
        onClick={() => act('toggle_lock')}
      >
        {scannerLocked ? 'Locked' : 'Unlocked'}
      </Button>
      <Button disabled={scannerLocked} onClick={() => act('toggle_door')}>
        {scannerOpen ? 'Close' : 'Open'}
      </Button>
    </>
  );
};

const SubjectStatus = ({ status }: { status?: number | null }) => {
  if (status === SUBJECT_CONSCIOUS) {
    return (
      <Box inline color="good">
        Conscious
      </Box>
    );
  }
  if (status === SUBJECT_SOFTER_CRIT || status === SUBJECT_SOFT_CRIT) {
    return (
      <Box inline color="average">
        Critical
      </Box>
    );
  }
  if (status === SUBJECT_UNCONSCIOUS) {
    return (
      <Box inline color="average">
        Unconscious
      </Box>
    );
  }
  if (status === SUBJECT_TRANSFORMING) {
    return (
      <Box inline color="bad">
        Transforming
      </Box>
    );
  }
  if (status === SUBJECT_DEAD) {
    return (
      <Box inline color="bad">
        Dead
      </Box>
    );
  }
  return <Box inline>Unknown</Box>;
};

const DnaScannerContent = () => {
  const { data } = useBackend<DnaConsoleData>();
  const {
    subjectName,
    isScannerConnected,
    isViableSubject,
    subjectHealth,
    subjectRads,
    subjectStatus,
  } = data;

  if (!isScannerConnected) {
    return <Box color="bad">DNA Scanner is not connected.</Box>;
  }
  if (!isViableSubject) {
    return <Box color="average">No viable subject found in DNA Scanner.</Box>;
  }

  const healthValue = subjectHealth ?? 0;
  const radsValue = subjectRads ?? 0;

  return (
    <LabeledList>
      <LabeledList.Item label="Status">
        {subjectName}
        <Icon mx={1} color="label" name="long-arrow-alt-right" />
        <SubjectStatus status={subjectStatus} />
      </LabeledList.Item>
      <LabeledList.Item label="Health">
        <ProgressBar
          value={healthValue}
          minValue={0}
          maxValue={100}
          ranges={{
            olive: [101, Infinity],
            good: [70, 101],
            average: [30, 70],
            bad: [-Infinity, 30],
          }}
        >
          {healthValue}%
        </ProgressBar>
      </LabeledList.Item>
      <LabeledList.Item label="Radiation">
        <ProgressBar
          value={radsValue}
          minValue={0}
          maxValue={100}
          ranges={{
            bad: [71, Infinity],
            average: [30, 71],
            good: [0, 30],
            olive: [-Infinity, 0],
          }}
        >
          {radsValue}%
        </ProgressBar>
      </LabeledList.Item>
    </LabeledList>
  );
};

export const DnaConsoleCommands = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const { hasDisk, isInjectorReady, injectorSeconds } = data;
  const view = getViewState(data.view);
  const consoleMode = view.consoleMode ?? CONSOLE_MODE_STORAGE;

  return (
    <Section
      title="DNA Console"
      buttons={
        !isInjectorReady && (
          <Box lineHeight="20px" color="label">
            Injector on cooldown ({injectorSeconds}s)
          </Box>
        )
      }
    >
      <LabeledList>
        <LabeledList.Item label="Mode">
          <Button
            selected={consoleMode === CONSOLE_MODE_STORAGE}
            onClick={() =>
              act('set_view', {
                consoleMode: CONSOLE_MODE_STORAGE,
              })
            }
          >
            Storage
          </Button>
          <Button
            disabled={!data.isViableSubject}
            selected={consoleMode === CONSOLE_MODE_SEQUENCER}
            onClick={() => {
              act('set_view', {
                consoleMode: CONSOLE_MODE_SEQUENCER,
              });
              act('all_check_discovery');
            }}
          >
            Sequencer
          </Button>
          <Button
            selected={consoleMode === CONSOLE_MODE_ENZYMES}
            onClick={() =>
              act('set_view', {
                consoleMode: CONSOLE_MODE_ENZYMES,
              })
            }
          >
            Enzymes
          </Button>
        </LabeledList.Item>
        {!!hasDisk && (
          <LabeledList.Item label="Disk">
            <Button
              icon="eject"
              onClick={() => {
                act('eject_disk');
                act('set_view', {
                  storageMode: STORAGE_MODE_CONSOLE,
                });
              }}
            >
              Eject
            </Button>
          </LabeledList.Item>
        )}
      </LabeledList>
    </Section>
  );
};

const StorageButtons = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const { hasDisk } = data;
  const view = getViewState(data.view);
  const storageMode = view.storageMode ?? STORAGE_MODE_CONSOLE;
  const storageConsSubMode =
    view.storageConsSubMode ?? STORAGE_CONS_SUBMODE_MUTATIONS;
  const storageDiskSubMode =
    view.storageDiskSubMode ?? STORAGE_DISK_SUBMODE_MUTATIONS;

  return (
    <>
      {storageMode === STORAGE_MODE_CONSOLE && (
        <>
          <Button
            selected={storageConsSubMode === STORAGE_CONS_SUBMODE_MUTATIONS}
            onClick={() =>
              act('set_view', {
                storageConsSubMode: STORAGE_CONS_SUBMODE_MUTATIONS,
              })
            }
          >
            Mutations
          </Button>
          <Button
            selected={storageConsSubMode === STORAGE_CONS_SUBMODE_CHROMOSOMES}
            onClick={() =>
              act('set_view', {
                storageConsSubMode: STORAGE_CONS_SUBMODE_CHROMOSOMES,
              })
            }
          >
            Chromosomes
          </Button>
        </>
      )}
      {storageMode === STORAGE_MODE_DISK && (
        <>
          <Button
            selected={storageDiskSubMode === STORAGE_DISK_SUBMODE_MUTATIONS}
            onClick={() =>
              act('set_view', {
                storageDiskSubMode: STORAGE_DISK_SUBMODE_MUTATIONS,
              })
            }
          >
            Mutations
          </Button>
          <Button
            selected={storageDiskSubMode === STORAGE_DISK_SUBMODE_ENZYMES}
            onClick={() =>
              act('set_view', {
                storageDiskSubMode: STORAGE_DISK_SUBMODE_ENZYMES,
              })
            }
          >
            Enzymes
          </Button>
        </>
      )}
      <Box inline mr={1} />
      <Button
        selected={storageMode === STORAGE_MODE_CONSOLE}
        onClick={() =>
          act('set_view', {
            storageMode: STORAGE_MODE_CONSOLE,
            storageConsSubMode:
              storageConsSubMode || STORAGE_CONS_SUBMODE_MUTATIONS,
          })
        }
      >
        Console
      </Button>
      <Button
        disabled={!hasDisk}
        selected={storageMode === STORAGE_MODE_DISK}
        onClick={() =>
          act('set_view', {
            storageMode: STORAGE_MODE_DISK,
            storageDiskSubMode:
              storageDiskSubMode || STORAGE_DISK_SUBMODE_MUTATIONS,
          })
        }
      >
        Disk
      </Button>
      <Button
        selected={storageMode === STORAGE_MODE_ADVINJ}
        onClick={() =>
          act('set_view', {
            storageMode: STORAGE_MODE_ADVINJ,
          })
        }
      >
        Adv. Injector
      </Button>
    </>
  );
};

const DnaConsoleStorage = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const view = getViewState(data.view);
  const storage = getStorage(data.storage);
  const storageMode = view.storageMode ?? STORAGE_MODE_CONSOLE;
  const storageConsSubMode =
    view.storageConsSubMode ?? STORAGE_CONS_SUBMODE_MUTATIONS;
  const storageDiskSubMode =
    view.storageDiskSubMode ?? STORAGE_DISK_SUBMODE_MUTATIONS;
  const { diskMakeupBuffer, diskHasMakeup } = data;
  const diskMakeup =
    diskMakeupBuffer && !Array.isArray(diskMakeupBuffer)
      ? diskMakeupBuffer
      : null;

  return (
    <Section title="Storage" buttons={<StorageButtons />}>
      {storageMode === STORAGE_MODE_CONSOLE &&
        storageConsSubMode === STORAGE_CONS_SUBMODE_MUTATIONS && (
          <StorageMutations mutations={storage.console ?? []} />
        )}
      {storageMode === STORAGE_MODE_CONSOLE &&
        storageConsSubMode === STORAGE_CONS_SUBMODE_CHROMOSOMES && (
          <StorageChromosomes />
        )}
      {storageMode === STORAGE_MODE_DISK &&
        storageDiskSubMode === STORAGE_DISK_SUBMODE_MUTATIONS && (
          <StorageMutations mutations={storage.disk ?? []} />
        )}
      {storageMode === STORAGE_MODE_DISK &&
        storageDiskSubMode === STORAGE_DISK_SUBMODE_ENZYMES && (
          <>
            <GeneticMakeupInfo makeup={diskMakeup} />
            <Button
              icon="times"
              color="red"
              disabled={!diskHasMakeup}
              onClick={() => act('del_makeup_disk')}
            >
              Delete
            </Button>
          </>
        )}
      {storageMode === STORAGE_MODE_ADVINJ && <DnaConsoleAdvancedInjectors />}
    </Section>
  );
};

const StorageMutations = ({
  customMode = '',
  mutations = [],
}: {
  customMode?: string;
  mutations?: DnaMutation[];
}) => {
  const { data, act } = useBackend<DnaConsoleData>();
  const view = getViewState(data.view);
  const storageMode = view.storageMode ?? STORAGE_MODE_CONSOLE;
  const mode = storageMode + customMode;

  let mutationRef = view[`storage${mode}MutationRef`];
  let mutation = mutations.find((m) => m.ByondRef === mutationRef);

  if (!mutation && mutations.length > 0) {
    mutation = mutations[0];
    mutationRef = mutation.ByondRef;
  }

  return (
    <Stack>
      <Stack.Item width="140px">
        <Section title={`${capitalize(storageMode)} Storage`}>
          {mutations.map((m, index) => (
            <Button
              key={m.ByondRef ?? `${m.Alias}-${index}`}
              fluid
              ellipsis
              color="transparent"
              selected={m.ByondRef === mutationRef}
              onClick={() =>
                act('set_view', {
                  [`storage${mode}MutationRef`]: m.ByondRef,
                })
              }
            >
              {m.Name || m.Alias}
            </Button>
          ))}
        </Section>
      </Stack.Item>
      <Stack.Item>
        <Divider vertical />
      </Stack.Item>
      <Stack.Item grow basis={0}>
        <Section title="Mutation Info">
          <MutationInfo mutation={mutation} />
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const StorageChromosomes = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const view = getViewState(data.view);
  const chromos = data.chromoStorage ?? [];
  const uniqueChromos = uniqByKey(chromos, (chromo) => chromo.Name);
  const chromoName = view.storageChromoName;
  const chromo = chromos.find((c) => c.Name === chromoName);

  return (
    <Stack>
      <Stack.Item width="140px">
        <Section title="Console Storage">
          {uniqueChromos.map((c) => (
            <Button
              key={c.Index}
              fluid
              ellipsis
              color="transparent"
              selected={c.Name === chromoName}
              onClick={() =>
                act('set_view', {
                  storageChromoName: c.Name,
                })
              }
            >
              {c.Name}
            </Button>
          ))}
        </Section>
      </Stack.Item>
      <Stack.Item>
        <Divider vertical />
      </Stack.Item>
      <Stack.Item grow basis={0}>
        <Section title="Chromosome Info">
          {!chromo ? (
            <Box color="label">Nothing to show.</Box>
          ) : (
            <>
              <LabeledList>
                <LabeledList.Item label="Name">{chromo.Name}</LabeledList.Item>
                <LabeledList.Item label="Description">
                  {chromo.Description}
                </LabeledList.Item>
                <LabeledList.Item label="Amount">
                  {chromos.filter((x) => x.Name === chromo.Name).length}
                </LabeledList.Item>
              </LabeledList>
              <Button
                mt={2}
                icon="eject"
                onClick={() =>
                  act('eject_chromo', {
                    chromo: chromo.Name,
                  })
                }
              >
                Eject Chromosome
              </Button>
            </>
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

const MutationInfo = ({ mutation }: { mutation?: DnaMutation }) => {
  const { data, act } = useBackend<DnaConsoleData>();
  const {
    diskCapacity,
    diskReadOnly,
    hasDisk,
    isInjectorReady,
    isCrisprReady,
    crisprCharges,
  } = data;
  const storage = getStorage(data.storage);
  const diskMutations = storage.disk ?? [];
  const mutationStorage = storage.console ?? [];
  const advInjectors = storage.injector ?? [];

  if (!mutation) {
    return <Box color="label">Nothing to show.</Box>;
  }
  if (mutation.Source === 'occupant' && !mutation.Discovered) {
    return (
      <LabeledList>
        <LabeledList.Item label="Name">{mutation.Alias}</LabeledList.Item>
      </LabeledList>
    );
  }

  const savedToConsole = Boolean(
    mutationStorage.find((x) => isSameMutation(x, mutation)),
  );
  const savedToDisk = Boolean(
    diskMutations.find((x) => isSameMutation(x, mutation)),
  );
  const combinedMutations = uniqByKey(
    [...diskMutations, ...mutationStorage],
    (m) => m.Name ?? m.Alias,
  ).filter((x) => x.Name !== mutation.Name);

  return (
    <>
      <LabeledList>
        <LabeledList.Item label="Name">
          <Box
            inline
            color={
              mutation.Quality !== undefined
                ? MUT_COLORS[mutation.Quality]
                : undefined
            }
          >
            {mutation.Name}
          </Box>
        </LabeledList.Item>
        <LabeledList.Item label="Description">
          {mutation.Description}
        </LabeledList.Item>
        <LabeledList.Item label="Instability">
          {mutation.Instability}
        </LabeledList.Item>
      </LabeledList>
      <Divider />
      <Box>
        {mutation.Source === 'disk' && (
          <MutationCombiner
            disabled={!hasDisk || diskCapacity <= 0 || Boolean(diskReadOnly)}
            mutations={combinedMutations}
            source={mutation}
          />
        )}
        {mutation.Source === 'console' && (
          <MutationCombiner mutations={combinedMutations} source={mutation} />
        )}
        {['occupant', 'disk', 'console'].includes(mutation.Source) && (
          <>
            <Dropdown
              width="240px"
              options={advInjectors.map((injector) => injector.name)}
              disabled={advInjectors.length === 0 || !mutation.Active}
              selected="Add to advanced injector"
              onSelected={(value) =>
                act('add_advinj_mut', {
                  mutref: mutation.ByondRef,
                  advinj: value,
                  source: mutation.Source,
                })
              }
            />
            <Button
              icon="syringe"
              disabled={!isInjectorReady || !mutation.Active}
              onClick={() =>
                act('print_injector', {
                  mutref: mutation.ByondRef,
                  is_activator: 1,
                  source: mutation.Source,
                })
              }
            >
              Print Activator
            </Button>
            <Button
              icon="syringe"
              disabled={!isInjectorReady || !mutation.Active}
              onClick={() =>
                act('print_injector', {
                  mutref: mutation.ByondRef,
                  is_activator: 0,
                  source: mutation.Source,
                })
              }
            >
              Print Mutator
            </Button>
            <Button
              icon="syringe"
              disabled={!mutation.Active || !isCrisprReady}
              onClick={() =>
                act('crispr', {
                  mutref: mutation.ByondRef,
                  source: mutation.Source,
                })
              }
            >
              {`CRISPR [${crisprCharges}]`}
            </Button>
          </>
        )}
      </Box>
      {['disk', 'occupant'].includes(mutation.Source) && (
        <Button
          icon="save"
          disabled={savedToConsole || !mutation.Active}
          onClick={() =>
            act('save_console', {
              mutref: mutation.ByondRef,
              source: mutation.Source,
            })
          }
        >
          Save to Console
        </Button>
      )}
      {['console', 'occupant'].includes(mutation.Source) && (
        <Button
          icon="save"
          disabled={
            savedToDisk ||
            !hasDisk ||
            diskCapacity <= 0 ||
            Boolean(diskReadOnly) ||
            !mutation.Active
          }
          onClick={() =>
            act('save_disk', {
              mutref: mutation.ByondRef,
              source: mutation.Source,
            })
          }
        >
          Save to Disk
        </Button>
      )}
      {['console', 'disk', 'injector'].includes(mutation.Source) && (
        <Button
          icon="times"
          color="red"
          onClick={() =>
            act(`delete_${mutation.Source}_mut`, {
              mutref: mutation.ByondRef,
            })
          }
        >
          {`Delete from ${mutation.Source}`}
        </Button>
      )}
      {mutation.Source === 'occupant' &&
        (mutation.Class === MUT_EXTRA || !!mutation.Scrambled) && (
          <Button
            onClick={() =>
              act('nullify', {
                mutref: mutation.ByondRef,
              })
            }
          >
            Nullify
          </Button>
        )}
      <Divider />
      <ChromosomeInfo
        disabled={mutation.Source !== 'occupant'}
        mutation={mutation}
      />
    </>
  );
};

const ChromosomeInfo = ({
  mutation,
  disabled,
}: {
  mutation: DnaMutation;
  disabled: boolean;
}) => {
  const { act } = useBackend<DnaConsoleData>();

  if (mutation.CanChromo === CHROMOSOME_NEVER) {
    return <Box color="label">No compatible chromosomes</Box>;
  }
  if (mutation.CanChromo === CHROMOSOME_NONE) {
    if (disabled) {
      return <Box color="label">No chromosome applied.</Box>;
    }
    const validStoredChromos = mutation.ValidStoredChromos ?? [];
    return (
      <>
        <Dropdown
          width="240px"
          options={validStoredChromos}
          disabled={validStoredChromos.length === 0}
          selected={
            validStoredChromos.length === 0
              ? 'No Suitable Chromosomes'
              : 'Select a chromosome'
          }
          onSelected={(value) =>
            act('apply_chromo', {
              chromo: value,
              mutref: mutation.ByondRef,
            })
          }
        />
        <Box color="label" mt={1}>
          Compatible with: {mutation.ValidChromos}
        </Box>
      </>
    );
  }
  if (mutation.CanChromo === CHROMOSOME_USED) {
    return (
      <Box color="label">Applied chromosome: {mutation.AppliedChromo}</Box>
    );
  }
  return null;
};

const DnaConsoleSequencer = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const storage = getStorage(data.storage);
  const view = getViewState(data.view);
  const mutations = storage.occupant ?? [];
  const { isJokerReady, isMonkey, jokerSeconds, subjectStatus } = data;
  const { sequencerMutation, jokerActive } = view;
  const mutation = mutations.find((m) => m.Alias === sequencerMutation);

  return (
    <>
      <Stack mb={1}>
        <Stack.Item width={mutations.length <= 8 ? '154px' : '174px'}>
          <Section
            title="Sequences"
            height="214px"
            overflowY={mutations.length > 8 ? 'scroll' : undefined}
          >
            {mutations.map((m) => (
              <GenomeImage
                key={m.Alias}
                url={m.Image ? resolveAsset(m.Image) : ''}
                selected={m.Alias === sequencerMutation}
                onClick={() => {
                  act('set_view', {
                    sequencerMutation: m.Alias,
                  });
                  act('check_discovery', {
                    alias: m.Alias,
                  });
                }}
              />
            ))}
          </Section>
        </Stack.Item>
        <Stack.Item grow basis={0}>
          <Section title="Sequence Info" minHeight="100%">
            <MutationInfo mutation={mutation} />
          </Section>
        </Stack.Item>
      </Stack>
      {subjectStatus === SUBJECT_DEAD ? (
        <Section color="bad">
          Genetic sequence corrupted. Subject diagnostic report: DECEASED.
        </Section>
      ) : isMonkey && mutation?.Name !== 'Monkified' ? (
        <Section color="bad">
          Genetic sequence corrupted. Subject diagnostic report: MONKEY.
        </Section>
      ) : subjectStatus === SUBJECT_TRANSFORMING ? (
        <Section color="bad">
          Genetic sequence corrupted. Subject diagnostic report: TRANSFORMING.
        </Section>
      ) : (
        <Section
          title="Genome Sequencer™"
          buttons={
            !isJokerReady ? (
              <Box lineHeight="20px" color="label">
                Joker on cooldown ({jokerSeconds}s)
              </Box>
            ) : jokerActive ? (
              <>
                <Box mr={1} inline color="label">
                  Click on a gene to reveal it.
                </Box>
                <Button
                  onClick={() =>
                    act('set_view', {
                      jokerActive: '',
                    })
                  }
                >
                  Cancel Joker
                </Button>
              </>
            ) : (
              <Button
                icon="crown"
                color="purple"
                onClick={() =>
                  act('set_view', {
                    jokerActive: '1',
                  })
                }
              >
                Use Joker
              </Button>
            )
          }
        >
          <GenomeSequencer mutation={mutation} />
        </Section>
      )}
    </>
  );
};

const GenomeImage = ({
  url,
  selected,
  onClick,
}: {
  url: string;
  selected: boolean;
  onClick: () => void;
}) => {
  return (
    <img
      src={url}
      alt=""
      style={{
        width: '64px',
        margin: '2px',
        marginLeft: '4px',
        outline: selected ? '2px solid #22aa00' : undefined,
        cursor: 'pointer',
      }}
      onClick={onClick}
    />
  );
};

const GeneCycler = ({
  gene,
  onChange,
  disabled,
  className,
  width,
  textAlign,
}: {
  gene: string;
  onChange?: (e: MouseEvent, nextGene: string) => void;
  disabled?: boolean;
  className?: string;
  width?: string;
  textAlign?: string;
}) => {
  const length = GENES.length;
  const index = GENES.indexOf(gene as (typeof GENES)[number]);
  const color = (disabled && GENE_COLORS.X) || GENE_COLORS[gene];

  return (
    <Button
      width={width}
      textAlign={textAlign}
      className={className}
      disabled={disabled}
      color={color}
      onClick={(e: MouseEvent) => {
        e.preventDefault();
        if (disabled || !onChange) {
          return;
        }
        if (index === -1) {
          onChange(e, GENES[0]);
          return;
        }
        const nextGene = GENES[(index + 1) % length];
        onChange(e, nextGene);
      }}
      onContextMenu={(e: MouseEvent) => {
        e.preventDefault();
        if (disabled || !onChange) {
          return;
        }
        if (index === -1) {
          onChange(e, GENES[length - 1]);
          return;
        }
        const prevGene = GENES[(index - 1 + length) % length];
        onChange(e, prevGene);
      }}
    >
      {gene}
    </Button>
  );
};

const GenomeSequencer = ({ mutation }: { mutation?: DnaMutation }) => {
  const { data, act } = useBackend<DnaConsoleData>();
  const view = getViewState(data.view);
  const { jokerActive } = view;

  if (!mutation) {
    return <Box color="average">No genome selected for sequencing.</Box>;
  }
  if (mutation.Scrambled) {
    return (
      <Box color="average">
        Sequence unreadable due to unpredictable mutation.
      </Box>
    );
  }

  const sequence = mutation.Sequence ?? '';
  const defaultSeq = mutation.DefaultSeq;
  const buttons: ReactNode[] = [];
  for (let i = 0; i < sequence.length; i++) {
    const gene = sequence.charAt(i);
    buttons.push(
      <GeneCycler
        key={i}
        width="22px"
        textAlign="center"
        disabled={Boolean(mutation.Scrambled) || mutation.Class !== MUT_NORMAL}
        className={
          defaultSeq?.charAt(i) === 'X' && !mutation.Active
            ? classes(['outline-solid', 'outline-color-orange'])
            : undefined
        }
        gene={gene}
        onChange={(e, nextGene) => {
          if (e.ctrlKey) {
            act('pulse_gene', {
              pos: i + 1,
              gene: 'X',
              alias: mutation.Alias,
            });
            return;
          }
          if (jokerActive) {
            act('pulse_gene', {
              pos: i + 1,
              gene: 'J',
              alias: mutation.Alias,
            });
            act('set_view', {
              jokerActive: '',
            });
            return;
          }
          act('pulse_gene', {
            pos: i + 1,
            gene: nextGene,
            alias: mutation.Alias,
          });
        }}
      />,
    );
  }

  const pairs: ReactNode[] = [];
  for (let i = 0; i < buttons.length; i += 2) {
    if (i % 8 === 0 && i !== 0) {
      pairs.push(
        <Box
          key={`${i}_divider`}
          inline
          position="relative"
          top="-17px"
          left="-1px"
          width="8px"
          height="2px"
          backgroundColor="label"
        />,
      );
    }

    pairs.push(
      <Box key={i} inline m={0.5}>
        {buttons[i]}
        <Box
          mt="-2px"
          ml="10px"
          width="2px"
          height="8px"
          backgroundColor="label"
        />
        {buttons[i + 1]}
      </Box>,
    );
  }

  return (
    <>
      <Box m={-0.5}>{pairs}</Box>
      <Box color="label" mt={1}>
        <b>Tip:</b> Ctrl+Click on the gene to set it to X. Right Click to cycle
        in reverse.
      </Box>
    </>
  );
};

const DnaConsoleEnzymes = () => {
  const { data } = useBackend<DnaConsoleData>();
  const { isScannerConnected } = data;

  if (!isScannerConnected) {
    return <Section color="bad">DNA Scanner is not connected.</Section>;
  }

  return (
    <>
      <Stack mb={1}>
        <Stack.Item width="155px">
          <RadiationEmitterSettings />
        </Stack.Item>
        <Stack.Item width="140px">
          <RadiationEmitterProbs />
        </Stack.Item>
        <Stack.Item grow basis={0}>
          <RadiationEmitterPulseBoard />
        </Stack.Item>
      </Stack>
      <GeneticMakeupBuffers />
    </>
  );
};

const RadiationEmitterSettings = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const { radStrength = 1, radDuration = 2 } = data;

  return (
    <Section title="Radiation Emitter" minHeight="100%">
      <LabeledList>
        <LabeledList.Item label="Output level">
          <NumberInput
            animated
            tickWhileDragging
            width="32px"
            step={1}
            stepPixelSize={10}
            value={radStrength}
            minValue={1}
            maxValue={RADIATION_STRENGTH_MAX}
            onChange={(value) =>
              act('set_pulse_strength', {
                val: value,
              })
            }
          />
        </LabeledList.Item>
        <LabeledList.Item label="Pulse duration">
          <NumberInput
            animated
            tickWhileDragging
            width="32px"
            step={1}
            stepPixelSize={10}
            value={radDuration}
            minValue={1}
            maxValue={RADIATION_DURATION_MAX}
            onChange={(value) =>
              act('set_pulse_duration', {
                val: value,
              })
            }
          />
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const RadiationEmitterProbs = () => {
  const { data } = useBackend<DnaConsoleData>();
  const { stdDevAcc = '', stdDevStr = 0 } = data;

  return (
    <Section title="Probabilities" minHeight="100%">
      <LabeledList>
        <LabeledList.Item label="Accuracy" textAlign="right">
          {stdDevAcc}
        </LabeledList.Item>
        <LabeledList.Item label={`P(±${stdDevStr})`} textAlign="right">
          68 %
        </LabeledList.Item>
        <LabeledList.Item label={`P(±${stdDevStr * 2})`} textAlign="right">
          95 %
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const RadiationEmitterPulseBoard = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const subjectUNI = data.subjectUNI ?? '';

  const blocks: ReactNode[] = [];
  let buffer: ReactNode[] = [];
  for (let i = 0; i < subjectUNI.length; i++) {
    const char = subjectUNI.charAt(i);
    buffer.push(
      <Button
        fluid
        key={i}
        textAlign="center"
        onClick={() =>
          act('makeup_pulse', {
            index: i + 1,
          })
        }
      >
        {char}
      </Button>,
    );
    if (buffer.length >= 3) {
      blocks.push(
        <Box key={i} inline width="22px" mx="1px">
          {buffer}
        </Box>,
      );
      buffer = [];
    }
  }

  return (
    <Section title="Unique Enzymes" minHeight="100%" position="relative">
      <Box mx="-1px">{blocks}</Box>
    </Section>
  );
};

const GeneticMakeupBuffers = () => {
  const { data, act } = useBackend<DnaConsoleData>();
  const { diskHasMakeup, hasDisk, isViableSubject, makeupCapacity = 3 } = data;
  const makeupStorage =
    data.makeupStorage && !Array.isArray(data.makeupStorage)
      ? data.makeupStorage
      : {};

  const elements: ReactNode[] = [];
  for (let i = 1; i <= makeupCapacity; i++) {
    const rawMakeup = makeupStorage[String(i)];
    const makeup =
      rawMakeup && !Array.isArray(rawMakeup) ? rawMakeup : undefined;
    elements.push(
      <Collapsible
        key={i}
        title={makeup ? makeup.label || makeup.name : `Slot ${i}`}
        buttons={
          <>
            {!!(hasDisk && diskHasMakeup) && (
              <Button
                mr={1}
                disabled={!hasDisk || !diskHasMakeup}
                onClick={() =>
                  act('load_makeup_disk', {
                    index: i,
                  })
                }
              >
                Import from disk
              </Button>
            )}
            <Button
              disabled={!isViableSubject}
              onClick={() =>
                act('save_makeup_console', {
                  index: i,
                })
              }
            >
              Save
            </Button>
            <Button
              ml={1}
              icon="times"
              color="red"
              disabled={!makeup}
              onClick={() =>
                act('del_makeup_console', {
                  index: i,
                })
              }
            />
          </>
        }
      >
        <GeneticMakeupBufferInfo index={i} makeup={makeup} />
      </Collapsible>,
    );
  }

  return <Section title="Genetic Makeup Buffers">{elements}</Section>;
};

const GeneticMakeupInfo = ({ makeup }: { makeup?: GeneticMakeup | null }) => {
  return (
    <Section title="Enzyme Information">
      <LabeledList>
        <LabeledList.Item label="Name">
          {makeup?.name || 'None'}
        </LabeledList.Item>
        <LabeledList.Item label="Blood Type">
          {makeup?.blood_type || 'None'}
        </LabeledList.Item>
        <LabeledList.Item label="Unique Enzyme">
          {makeup?.UE || 'None'}
        </LabeledList.Item>
        <LabeledList.Item label="Unique Identifier">
          {makeup?.UI || 'None'}
        </LabeledList.Item>
      </LabeledList>
    </Section>
  );
};

const GeneticMakeupBufferInfo = ({
  index,
  makeup,
}: {
  index: number;
  makeup?: GeneticMakeup | null;
}) => {
  const { act, data } = useBackend<DnaConsoleData>();
  const { isViableSubject, hasDisk, diskReadOnly, isInjectorReady } = data;
  const actionMakeupApply = isViableSubject ? 'makeup_apply' : 'makeup_delay';

  if (!makeup) {
    return <Box color="average">No stored subject data.</Box>;
  }

  return (
    <>
      <GeneticMakeupInfo makeup={makeup} />
      <Divider />
      <Box bold color="label" mb={1}>
        Makeup Actions
      </Box>
      <LabeledList>
        <LabeledList.Item label="Enzymes">
          <Button
            icon="syringe"
            disabled={!isInjectorReady}
            onClick={() =>
              act('makeup_injector', {
                index,
                type: 'ue',
              })
            }
          >
            Print
          </Button>
          <Button
            icon="exchange-alt"
            onClick={() =>
              act(actionMakeupApply, {
                index,
                type: 'ue',
              })
            }
          >
            Transfer
            {!isViableSubject && ' (Delayed)'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Identity">
          <Button
            icon="syringe"
            disabled={!isInjectorReady}
            onClick={() =>
              act('makeup_injector', {
                index,
                type: 'ui',
              })
            }
          >
            Print
          </Button>
          <Button
            icon="exchange-alt"
            onClick={() =>
              act(actionMakeupApply, {
                index,
                type: 'ui',
              })
            }
          >
            Transfer
            {!isViableSubject && ' (Delayed)'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="Full Makeup">
          <Button
            icon="syringe"
            disabled={!isInjectorReady}
            onClick={() =>
              act('makeup_injector', {
                index,
                type: 'mixed',
              })
            }
          >
            Print
          </Button>
          <Button
            icon="exchange-alt"
            onClick={() =>
              act(actionMakeupApply, {
                index,
                type: 'mixed',
              })
            }
          >
            Transfer
            {!isViableSubject && ' (Delayed)'}
          </Button>
        </LabeledList.Item>
        <LabeledList.Item label="">
          <Button
            icon="save"
            disabled={!hasDisk || Boolean(diskReadOnly)}
            onClick={() =>
              act('save_makeup_disk', {
                index,
              })
            }
          >
            Export To Disk
          </Button>
        </LabeledList.Item>
      </LabeledList>
    </>
  );
};

const DnaConsoleAdvancedInjectors = () => {
  const { act, data } = useBackend<DnaConsoleData>();
  const { maxAdvInjectors, isInjectorReady } = data;
  const storage = getStorage(data.storage);
  const advInjectors = storage.injector ?? [];

  return (
    <Section title="Advanced Injectors">
      {advInjectors.map((injector, index) => (
        <Collapsible
          key={injector.name}
          title={injector.name}
          buttons={
            <>
              <Button
                icon="syringe"
                disabled={!isInjectorReady}
                onClick={() =>
                  act('print_adv_inj', {
                    name: injector.name,
                  })
                }
              >
                Print
              </Button>
              <Button
                ml={1}
                color="red"
                icon="times"
                onClick={() =>
                  act('del_adv_inj', {
                    name: injector.name,
                  })
                }
              />
            </>
          }
        >
          <StorageMutations
            mutations={injector.mutations}
            customMode={`advinj${index}`}
          />
        </Collapsible>
      ))}
      <Box mt={2}>
        <Button.Input
          minWidth="200px"
          buttonText="Create new injector"
          disabled={advInjectors.length >= maxAdvInjectors}
          onCommit={(value) =>
            act('new_adv_inj', {
              name: value,
            })
          }
        />
      </Box>
    </Section>
  );
};

const MutationCombiner = ({
  mutations = [],
  source,
  disabled,
}: {
  mutations?: DnaMutation[];
  source: DnaMutation;
  disabled?: boolean;
}) => {
  const { act } = useBackend<DnaConsoleData>();

  const brefFromName = (name: string) => {
    return mutations.find((mutation) => mutation.Name === name)?.ByondRef;
  };

  return (
    <Dropdown
      key={source.ByondRef}
      width="240px"
      options={mutations
        .map((mutation) => mutation.Name)
        .filter((name): name is string => Boolean(name))}
      disabled={disabled || mutations.length === 0}
      selected="Combine mutations"
      onSelected={(value) =>
        act(`combine_${source.Source}`, {
          firstref: brefFromName(value),
          secondref: source.ByondRef,
        })
      }
    />
  );
};
