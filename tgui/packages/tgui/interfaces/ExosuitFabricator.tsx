import { Fragment } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Input,
  NumberInput,
  ProgressBar,
  Section,
  Stack,
} from 'tgui-core/components';
import { formatMoney, formatSiUnit } from 'tgui-core/format';
import { BooleanLike, classes } from 'tgui-core/react';
import { createSearch } from 'tgui-core/string';

import { useBackend, useSharedState } from '../backend';
import { Window } from '../layouts';

type Material = {
  name: string;
  ref: string;
  amount: number;
  sheets: number;
  removable: BooleanLike;
};

type Part = {
  name: string;
  desc?: string | null;
  printTime: number;
  cost?: Record<string, number> | [];
  id: string;
  subCategory?: string | string[] | null;
  categoryOverride?: string[] | null;
  searchMeta?: string | null;
};

type BuildingPart = {
  name: string;
  duration: number;
  printTime: number;
};

type ExosuitFabricatorData = {
  materials?: Material[] | null;
  buildingPart?: BuildingPart | null;
  storedPart?: string | { name: string } | null;
  queue?: Part[] | null;
  isProcessingQueue?: BooleanLike;
  partSets?: string[] | null;
  buildableParts?: Record<string, Part[]> | [] | null;
};

type BuildColorResult = {
  color: number;
  deficit: number;
};

type PartFormat = {
  textColor: number;
  materials: Record<string, BuildColorResult>;
};

type FormattedPart = Part & {
  format: PartFormat;
};

const MATERIAL_KEYS: Record<string, string> = {
  iron: 'sheet-metal_3',
  glass: 'sheet-glass_3',
  silver: 'sheet-silver_3',
  gold: 'sheet-gold_3',
  diamond: 'sheet-diamond',
  plasma: 'sheet-plasma_3',
  uranium: 'sheet-uranium',
  bananium: 'sheet-bananium',
  titanium: 'sheet-titanium_3',
  'bluespace crystal': 'polycrystal',
  plastic: 'sheet-plastic_3',
};

const COLOR_NONE = 0;
const COLOR_AVERAGE = 1;
const COLOR_BAD = 2;

const COLOR_KEYS: Record<number, string | undefined> = {
  [COLOR_NONE]: undefined,
  [COLOR_AVERAGE]: 'average',
  [COLOR_BAD]: 'bad',
};

const getPartCost = (part: Part): Record<string, number> => {
  if (!part.cost || Array.isArray(part.cost)) {
    return {};
  }
  return part.cost;
};

const materialArrayToObj = (materials: Material[]): Record<string, number> => {
  const materialObj: Record<string, number> = {};

  for (const material of materials) {
    materialObj[material.name] = material.amount;
  }

  return materialObj;
};

const partBuildColor = (
  cost: number,
  tally: number,
  material: number,
): BuildColorResult => {
  if (cost > material) {
    return { color: COLOR_BAD, deficit: cost - material };
  }

  if (tally > material) {
    return { color: COLOR_AVERAGE, deficit: cost };
  }

  if (cost + tally > material) {
    return { color: COLOR_AVERAGE, deficit: cost + tally - material };
  }

  return { color: COLOR_NONE, deficit: 0 };
};

const partCondFormat = (
  materials: Record<string, number>,
  tally: Record<string, number>,
  part: Part,
): PartFormat => {
  const format: PartFormat = { textColor: COLOR_NONE, materials: {} };
  const partCost = getPartCost(part);

  for (const mat of Object.keys(partCost)) {
    const result = partBuildColor(
      partCost[mat],
      tally[mat] || 0,
      materials[mat] || 0,
    );
    format.materials[mat] = result;

    if (result.color > format.textColor) {
      format.textColor = result.color;
    }
  }

  return format;
};

const queueCondFormat = (materials: Record<string, number>, queue: Part[]) => {
  const materialTally: Record<string, number> = {};
  const matFormat: Record<string, BuildColorResult> = {};
  const missingMatTally: Record<string, number> = {};
  const textColors: Record<number, number> = {};

  queue.forEach((part, index) => {
    textColors[index] = COLOR_NONE;
    const partCost = getPartCost(part);
    for (const mat of Object.keys(partCost)) {
      materialTally[mat] = materialTally[mat] || 0;
      missingMatTally[mat] = missingMatTally[mat] || 0;

      matFormat[mat] = partBuildColor(
        partCost[mat],
        materialTally[mat],
        materials[mat] || 0,
      );

      if (matFormat[mat].color !== COLOR_NONE) {
        if (textColors[index] < matFormat[mat].color) {
          textColors[index] = matFormat[mat].color;
        }
      } else {
        materialTally[mat] += partCost[mat];
      }

      missingMatTally[mat] += matFormat[mat].deficit;
    }
  });

  return { materialTally, missingMatTally, textColors, matFormat };
};

const searchFilter = (
  search: string,
  allParts: Record<string, Part[]>,
): Part[] => {
  if (!search.length) {
    return [];
  }
  const resultFilter = createSearch<Part>(
    search,
    (part) => (part.name || '') + (part.desc || '') + (part.searchMeta || ''),
  );
  const seen = new Set<string>();
  const searchResults: Part[] = [];
  for (const category of Object.keys(allParts)) {
    const categoryParts = Array.isArray(allParts[category])
      ? allParts[category]
      : [];
    for (const part of categoryParts) {
      if (!resultFilter(part)) {
        continue;
      }
      const key = part.id || part.name;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      searchResults.push(part);
    }
  }
  return searchResults;
};

export const ExosuitFabricator = () => {
  const { act, data } = useBackend<ExosuitFabricatorData>();
  const queue = Array.isArray(data.queue) ? data.queue : [];
  const materials = Array.isArray(data.materials) ? data.materials : [];
  const materialAsObj = materialArrayToObj(materials);
  const { materialTally, missingMatTally, textColors } = queueCondFormat(
    materialAsObj,
    queue,
  );
  const [displayMatCost, setDisplayMatCost] = useSharedState(
    'display_mats',
    false,
  );

  return (
    <Window title="Exosuit Fabricator" width={1100} height={640}>
      <Window.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Stack fill>
              <Stack.Item grow>
                <Section fill title="Materials">
                  <Materials />
                </Section>
              </Stack.Item>
              <Stack.Item>
                <Section fill title="Settings">
                  <Button.Checkbox
                    onClick={() => setDisplayMatCost(!displayMatCost)}
                    checked={displayMatCost}
                  >
                    Display Material Costs
                  </Button.Checkbox>
                </Section>
              </Stack.Item>
            </Stack>
          </Stack.Item>
          <Stack.Item grow>
            <Stack fill>
              <Stack.Item>
                <Section
                  fill
                  title="Categories"
                  buttons={
                    <Button onClick={() => act('sync_rnd')}>
                      R&amp;D Sync
                    </Button>
                  }
                >
                  <PartSets />
                </Section>
              </Stack.Item>
              <Stack.Item grow>
                <PartLists
                  queueMaterials={materialTally}
                  materials={materialAsObj}
                />
              </Stack.Item>
              <Stack.Item width="420px">
                <Queue
                  queueMaterials={materialTally}
                  missingMaterials={missingMatTally}
                  textColors={textColors}
                />
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};

const EjectMaterial = ({ material }: { material: Material }) => {
  const { act } = useBackend<ExosuitFabricatorData>();
  const { name, removable, sheets, ref } = material;
  const [removeMaterials, setRemoveMaterials] = useSharedState(
    'remove_mats_' + name,
    1,
  );
  const maxSheets = Math.max(1, sheets || 0);
  const clampedRemove = Math.min(Math.max(1, removeMaterials), maxSheets);

  return (
    <>
      <NumberInput
        width="30px"
        animated
        tickWhileDragging
        value={clampedRemove}
        step={1}
        minValue={1}
        maxValue={maxSheets}
        onChange={(value) => {
          const newVal = Math.round(value);
          if (Number.isInteger(newVal)) {
            setRemoveMaterials(newVal);
          }
        }}
      />
      <Button
        icon="eject"
        disabled={!removable}
        onClick={() =>
          act('remove_mat', {
            ref,
            amount: clampedRemove,
          })
        }
      />
    </>
  );
};

const Materials = () => {
  const { data } = useBackend<ExosuitFabricatorData>();
  const materials = Array.isArray(data.materials) ? data.materials : [];
  return (
    <Flex wrap>
      {materials.map((material) => (
        <Flex.Item key={material.name} width="80px">
          <MaterialAmount
            name={material.name}
            amount={material.amount}
            isFormatSi
          />
          <Box mt={1} textAlign="center">
            <EjectMaterial material={material} />
          </Box>
        </Flex.Item>
      ))}
    </Flex>
  );
};

type MaterialAmountProps = {
  name: string;
  amount: number;
  isFormatSi?: boolean;
  isFormatMoney?: boolean;
  color?: string;
  style?: React.CSSProperties;
};

const MaterialAmount = ({
  name,
  amount,
  isFormatSi,
  isFormatMoney,
  color,
  style,
}: MaterialAmountProps) => {
  return (
    <Flex direction="column" textAlign="center">
      <Flex.Item>
        <Box
          className={classes(['sheetmaterials32x32', MATERIAL_KEYS[name]])}
          style={style}
        />
      </Flex.Item>
      <Flex.Item color={color}>
        {(isFormatSi && formatSiUnit(amount, 0)) ||
          (isFormatMoney && formatMoney(amount)) ||
          amount}
      </Flex.Item>
    </Flex>
  );
};

const getBuildablePartsMap = (
  raw: ExosuitFabricatorData['buildableParts'],
): Record<string, Part[]> => {
  if (!raw || Array.isArray(raw)) {
    return {};
  }
  return raw;
};

const getFirstValidPartSet = (
  partSets: string[],
  buildableParts: Record<string, Part[]>,
): string => {
  for (const set of partSets) {
    if (Array.isArray(buildableParts[set]) && buildableParts[set].length > 0) {
      return set;
    }
  }
  return '';
};

const PartSets = () => {
  const { data } = useBackend<ExosuitFabricatorData>();
  const partSets = Array.isArray(data.partSets) ? data.partSets : [];
  const buildableParts = getBuildablePartsMap(data.buildableParts);
  const defaultTab = getFirstValidPartSet(partSets, buildableParts);
  const [selectedPartTab, setSelectedPartTab] = useSharedState(
    'part_tab',
    defaultTab,
  );
  const activeTab =
    selectedPartTab && buildableParts[selectedPartTab]
      ? selectedPartTab
      : defaultTab;

  return (
    <>
      {partSets
        .filter((set) => buildableParts[set])
        .map((set) => (
          <Button
            key={set}
            fluid
            color="transparent"
            selected={set === activeTab}
            onClick={() => setSelectedPartTab(set)}
          >
            {set}
          </Button>
        ))}
    </>
  );
};

type PartListsProps = {
  queueMaterials: Record<string, number>;
  materials: Record<string, number>;
};

const PartLists = ({ queueMaterials, materials }: PartListsProps) => {
  const { data } = useBackend<ExosuitFabricatorData>();
  const partSets = Array.isArray(data.partSets) ? data.partSets : [];
  const buildableParts = getBuildablePartsMap(data.buildableParts);
  const defaultTab = getFirstValidPartSet(partSets, buildableParts);

  const [selectedPartTab] = useSharedState('part_tab', defaultTab);
  const [searchText, setSearchText] = useSharedState('search_text', '');

  const activePartTab =
    selectedPartTab && buildableParts[selectedPartTab]
      ? selectedPartTab
      : defaultTab;

  if (!activePartTab && !searchText) {
    return null;
  }

  let searchResults: FormattedPart[] = [];
  const categorizedParts: Record<string, FormattedPart[]> = { Parts: [] };

  if (!searchText) {
    const tabParts = Array.isArray(buildableParts[activePartTab])
      ? buildableParts[activePartTab]
      : [];
    for (const part of tabParts) {
      const formatted: FormattedPart = {
        ...part,
        format: partCondFormat(materials, queueMaterials, part),
      };
      if (Array.isArray(part.subCategory)) {
        if (part.subCategory.length === 0) {
          categorizedParts.Parts.push(formatted);
        } else {
          for (const sub of part.subCategory) {
            if (!(sub in categorizedParts)) {
              categorizedParts[sub] = [];
            }
            categorizedParts[sub].push(formatted);
          }
        }
      } else if (part.subCategory) {
        if (!(part.subCategory in categorizedParts)) {
          categorizedParts[part.subCategory] = [];
        }
        categorizedParts[part.subCategory].push(formatted);
      } else {
        categorizedParts.Parts.push(formatted);
      }
    }
  } else {
    searchResults = searchFilter(searchText, buildableParts).map((part) => ({
      ...part,
      format: partCondFormat(materials, queueMaterials, part),
    }));
  }

  return (
    <Stack fill vertical>
      <Stack.Item>
        <Section fill>
          <Stack align="baseline">
            <Stack.Item>
              <Icon name="search" />
            </Stack.Item>
            <Stack.Item grow>
              <Input
                fluid
                value={searchText}
                placeholder="Search for..."
                onChange={(value) => setSearchText(value)}
              />
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>
      <Stack.Item grow>
        <Section fill scrollable>
          {searchText ? (
            <PartCategory
              name="Search Results"
              parts={searchResults}
              isForceShow
              placeholder="No matching results..."
            />
          ) : (
            Object.keys(categorizedParts).map((category) => (
              <PartCategory
                key={category}
                name={category}
                parts={categorizedParts[category]}
              />
            ))
          )}
        </Section>
      </Stack.Item>
    </Stack>
  );
};

type PartCategoryProps = {
  parts: FormattedPart[];
  name: string;
  isForceShow?: boolean;
  placeholder?: string;
};

const PartCategory = ({
  parts,
  name,
  isForceShow,
  placeholder,
}: PartCategoryProps) => {
  const { act, data } = useBackend<ExosuitFabricatorData>();
  const { buildingPart } = data;
  const [displayMatCost] = useSharedState('display_mats', false);

  if (!isForceShow && parts.length === 0) {
    return null;
  }

  return (
    <Section
      title={name}
      buttons={
        <Button
          disabled={!parts.length}
          color="good"
          icon="plus-circle"
          onClick={() =>
            act('add_queue_set', {
              part_list: parts.map((part) => part.id),
            })
          }
        >
          Queue All
        </Button>
      }
    >
      {!parts.length && placeholder}
      {parts.map((part) => {
        const partCost = getPartCost(part);
        return (
          <Fragment key={part.id || part.name}>
            <Stack align="center">
              <Stack.Item>
                <Button
                  disabled={Boolean(
                    buildingPart || part.format.textColor === COLOR_BAD,
                  )}
                  color="good"
                  icon="play"
                  onClick={() => act('build_part', { id: part.id })}
                />
              </Stack.Item>
              <Stack.Item>
                <Button
                  color="average"
                  icon="plus-circle"
                  onClick={() => act('add_queue_part', { id: part.id })}
                />
              </Stack.Item>
              <Stack.Item grow color={COLOR_KEYS[part.format.textColor]}>
                {part.name}
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="question-circle"
                  tooltip={`Build Time: ${part.printTime}s. ${part.desc || ''}`}
                  tooltipPosition="left"
                />
              </Stack.Item>
            </Stack>
            {displayMatCost && (
              <Stack mb={2}>
                {Object.keys(partCost).map((material) => (
                  <Stack.Item
                    key={material}
                    width="50px"
                    color={
                      COLOR_KEYS[
                        part.format.materials[material]?.color ?? COLOR_NONE
                      ]
                    }
                  >
                    <MaterialAmount
                      isFormatMoney
                      style={{
                        transform: 'scale(0.75) translate(0%, 10%)',
                      }}
                      name={material}
                      amount={partCost[material]}
                    />
                  </Stack.Item>
                ))}
              </Stack>
            )}
          </Fragment>
        );
      })}
    </Section>
  );
};

type QueueProps = {
  queueMaterials: Record<string, number>;
  missingMaterials: Record<string, number>;
  textColors: Record<number, number>;
};

const Queue = ({
  queueMaterials,
  missingMaterials,
  textColors,
}: QueueProps) => {
  const { act, data } = useBackend<ExosuitFabricatorData>();
  const { isProcessingQueue } = data;
  const queue = Array.isArray(data.queue) ? data.queue : [];

  return (
    <Stack fill vertical>
      <Stack.Item grow>
        <Section
          fill
          scrollable
          title="Queue"
          buttons={
            <>
              <Button.Confirm
                disabled={!queue.length}
                color="bad"
                icon="minus-circle"
                onClick={() => act('clear_queue')}
              >
                Clear Queue
              </Button.Confirm>
              {isProcessingQueue ? (
                <Button
                  disabled={!queue.length}
                  icon="stop"
                  onClick={() => act('stop_queue')}
                >
                  Stop
                </Button>
              ) : (
                <Button
                  disabled={!queue.length}
                  icon="play"
                  onClick={() => act('build_queue')}
                >
                  Build Queue
                </Button>
              )}
            </>
          }
        >
          <Stack fill vertical>
            <Stack.Item>
              <BeingBuilt />
            </Stack.Item>
            <Stack.Item>
              <QueueList textColors={textColors} />
            </Stack.Item>
          </Stack>
        </Section>
      </Stack.Item>
      {!!queue.length && (
        <Stack.Item>
          <Section title="Material Cost">
            <QueueMaterials
              queueMaterials={queueMaterials}
              missingMaterials={missingMaterials}
            />
          </Section>
        </Stack.Item>
      )}
    </Stack>
  );
};

type QueueMaterialsProps = {
  queueMaterials: Record<string, number>;
  missingMaterials: Record<string, number>;
};

const QueueMaterials = ({
  queueMaterials,
  missingMaterials,
}: QueueMaterialsProps) => {
  return (
    <Stack wrap>
      {Object.keys(queueMaterials).map((material) => (
        <Stack.Item key={material} textAlign="center">
          <MaterialAmount
            isFormatMoney
            name={material}
            amount={queueMaterials[material]}
          />
          {!!missingMaterials[material] && (
            <Box color="bad">{formatMoney(missingMaterials[material])}</Box>
          )}
        </Stack.Item>
      ))}
    </Stack>
  );
};

const QueueList = ({ textColors }: { textColors: Record<number, number> }) => {
  const { act, data } = useBackend<ExosuitFabricatorData>();
  const queue = Array.isArray(data.queue) ? data.queue : [];

  if (!queue.length) {
    return <>No parts in queue.</>;
  }

  return (
    <>
      {queue.map((part, index) => (
        <Stack key={`${part.id}-${index}`} wrap align="baseline">
          <Stack.Item>
            <Button
              icon="minus-circle"
              color="bad"
              onClick={() => act('del_queue_part', { index: index + 1 })}
            />
          </Stack.Item>
          <Stack.Item color={COLOR_KEYS[textColors[index] ?? COLOR_NONE]}>
            {part.name}
          </Stack.Item>
        </Stack>
      ))}
    </>
  );
};

const BeingBuilt = () => {
  const { data } = useBackend<ExosuitFabricatorData>();
  const { buildingPart, storedPart } = data;

  if (storedPart) {
    const name = typeof storedPart === 'string' ? storedPart : storedPart.name;
    return (
      <ProgressBar minValue={0} maxValue={1} value={1} color="average">
        <Stack>
          <Stack.Item grow>{name}</Stack.Item>
          <Stack.Item>Fabricator outlet obstructed...</Stack.Item>
        </Stack>
      </ProgressBar>
    );
  }

  if (buildingPart) {
    const { name, duration, printTime } = buildingPart;
    const timeLeft = Math.ceil(duration / 10);
    return (
      <ProgressBar
        minValue={0}
        maxValue={Math.max(1, printTime)}
        value={duration}
      >
        <Stack>
          <Stack.Item grow>{name}</Stack.Item>
          <Stack.Item>
            {timeLeft >= 0 ? `${timeLeft}s` : 'Dispensing...'}
          </Stack.Item>
        </Stack>
      </ProgressBar>
    );
  }

  return null;
};
