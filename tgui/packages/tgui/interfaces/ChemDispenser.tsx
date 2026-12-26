import {
  AnimatedNumber,
  Box,
  Button,
  Icon,
  LabeledList,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { toFixed } from 'tgui-core/math';
import { BooleanLike } from 'tgui-core/react';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ChemicalEntry = {
  id: string;
  title: string;
};

type BeakerReagent = {
  id?: string;
  name: string;
  volume: number;
};

type ChemDispenserData = {
  amount: number;
  energy: number | string;
  maxEnergy: number;
  isBeakerLoaded: BooleanLike;
  beakerContents?: BeakerReagent[];
  beakerCurrentVolume?: number | null;
  beakerMaxVolume?: number | null;
  beakerTransferAmounts?: number[] | null;
  chemicals?: ChemicalEntry[];
  recipes?: Record<string, Record<string, number>>;
  recordingRecipe?: Record<string, number> | null;
};

export const ChemDispenser = () => {
  const { act, data } = useBackend<ChemDispenserData>();
  const recording = Boolean(data.recordingRecipe);
  const recordingRecipe = data.recordingRecipe || {};
  const recipesMap = data.recipes || {};
  const recipes = Object.keys(recipesMap).map((name) => ({
    name,
    contents: recipesMap[name],
  }));
  const beakerTransferAmounts = data.beakerTransferAmounts || [];
  const beakerContents: BeakerReagent[] = recording
    ? Object.keys(recordingRecipe).map((id) => ({
        id,
        name: toTitleCase(id.replace(/_/g, ' ')),
        volume: recordingRecipe[id],
      }))
    : data.beakerContents || [];
  const chemicals = data.chemicals || [];
  const energy = Number(data.energy) || 0;
  const maxEnergy = data.maxEnergy || 1;

  return (
    <Window width={565} height={620}>
      <Window.Content scrollable>
        <Section
          title="Status"
          buttons={
            recording && (
              <Box inline mx={1} color="red">
                <Icon name="circle" mr={1} />
                Recording
              </Box>
            )
          }
        >
          <LabeledList>
            <LabeledList.Item label="Energy">
              <ProgressBar value={energy / maxEnergy}>
                {toFixed(energy) + ' units'}
              </ProgressBar>
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Recipes"
          buttons={
            <>
              {!recording && (
                <Box inline mx={1}>
                  <Button
                    color="transparent"
                    onClick={() => act('clear_recipes')}
                  >
                    Clear recipes
                  </Button>
                </Box>
              )}
              {!recording && (
                <Button
                  icon="circle"
                  disabled={!data.isBeakerLoaded}
                  onClick={() => act('record_recipe')}
                >
                  Record
                </Button>
              )}
              {recording && (
                <Button
                  icon="ban"
                  color="transparent"
                  onClick={() => act('cancel_recording')}
                >
                  Discard
                </Button>
              )}
              {recording && (
                <Button
                  icon="save"
                  color="green"
                  onClick={() => act('save_recording')}
                >
                  Save
                </Button>
              )}
            </>
          }
        >
          <Box mr={-1}>
            {recipes.map((recipe) => (
              <Button
                key={recipe.name}
                icon="tint"
                width="129.5px"
                lineHeight={1.75}
                onClick={() =>
                  act('dispense_recipe', {
                    recipe: recipe.name,
                  })
                }
              >
                {recipe.name}
              </Button>
            ))}
            {recipes.length === 0 && <Box color="light-gray">No recipes.</Box>}
          </Box>
        </Section>
        <Section
          title="Dispense"
          buttons={beakerTransferAmounts.map((amount) => (
            <Button
              key={amount}
              icon="plus"
              selected={amount === data.amount}
              onClick={() =>
                act('amount', {
                  target: amount,
                })
              }
            >
              {amount}
            </Button>
          ))}
        >
          <Box mr={-1}>
            {chemicals.map((chemical) => (
              <Button
                key={chemical.id}
                icon="tint"
                width="129.5px"
                lineHeight={1.75}
                onClick={() =>
                  act('dispense', {
                    reagent: chemical.id,
                  })
                }
              >
                {chemical.title}
              </Button>
            ))}
          </Box>
        </Section>
        <Section
          title="Beaker"
          buttons={beakerTransferAmounts.map((amount) => (
            <Button
              key={amount}
              icon="minus"
              disabled={recording}
              onClick={() => act('remove', { amount })}
            >
              {amount}
            </Button>
          ))}
        >
          <LabeledList>
            <LabeledList.Item
              label="Beaker"
              buttons={
                !!data.isBeakerLoaded && (
                  <Button
                    icon="eject"
                    disabled={!data.isBeakerLoaded}
                    onClick={() => act('eject')}
                  >
                    Eject
                  </Button>
                )
              }
            >
              {(recording && 'Virtual beaker') ||
                (data.isBeakerLoaded && (
                  <>
                    <AnimatedNumber
                      initial={0}
                      value={data.beakerCurrentVolume ?? 0}
                    />
                    /{data.beakerMaxVolume ?? 0} units
                  </>
                )) ||
                'No beaker'}
            </LabeledList.Item>
            <LabeledList.Item label="Contents">
              <Box color="label">
                {(!data.isBeakerLoaded && !recording && 'N/A') ||
                  (beakerContents.length === 0 && 'Nothing')}
              </Box>
              {beakerContents.map((chemical) => (
                <Box key={chemical.name} color="label">
                  <AnimatedNumber initial={0} value={chemical.volume} /> units
                  of {chemical.name}
                </Box>
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
