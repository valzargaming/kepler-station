import {
  AnimatedNumber,
  Box,
  Button,
  LabeledList,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';
import { toTitleCase } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type MixerChemical = {
  id: string;
  title: string;
  volume: number;
};

type BeakerReagent = {
  id?: string;
  name: string;
  volume: number;
};

type PortableChemMixerData = {
  amount: number;
  isBeakerLoaded: BooleanLike;
  beakerCurrentVolume?: number | null;
  beakerMaxVolume?: number | null;
  beakerTransferAmounts?: number[] | null;
  chemicals?: MixerChemical[];
  beakerContents?: BeakerReagent[];
  recordingRecipe?: Record<string, number> | never[] | null;
};

export const PortableChemMixer = () => {
  const { act, data } = useBackend<PortableChemMixerData>();
  const recordingRecipe =
    data.recordingRecipe && !Array.isArray(data.recordingRecipe)
      ? data.recordingRecipe
      : null;
  const recording = Boolean(recordingRecipe);
  const beakerTransferAmounts = data.beakerTransferAmounts || [];
  const beakerContents: BeakerReagent[] = recordingRecipe
    ? Object.keys(recordingRecipe).map((id) => ({
        id,
        name: toTitleCase(id.replace(/_/g, ' ')),
        volume: recordingRecipe[id],
      }))
    : data.beakerContents || [];
  const chemicals = [...(data.chemicals || [])].sort((a, b) =>
    a.title.localeCompare(b.title),
  );

  return (
    <Window width={645} height={550}>
      <Window.Content scrollable>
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
                width="150px"
                lineHeight="21px"
                onClick={() =>
                  act('dispense', {
                    reagent: chemical.id,
                  })
                }
              >
                {`(${chemical.volume}) ${chemical.title}`}
              </Button>
            ))}
          </Box>
        </Section>
        <Section
          title="Disposal controls"
          buttons={beakerTransferAmounts.map((amount) => (
            <Button
              key={amount}
              icon="minus"
              disabled={recording || !data.isBeakerLoaded}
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
                <Box key={chemical.id || chemical.name} color="label">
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
