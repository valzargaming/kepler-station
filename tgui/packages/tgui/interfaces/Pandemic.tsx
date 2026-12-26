import { useRef } from 'react';
import {
  Box,
  Button,
  Collapsible,
  Input,
  LabeledList,
  NoticeBox,
  Section,
  Stack,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PandemicBlood = {
  dna?: string;
  type?: string;
};

type PandemicSymptom = {
  name: string;
  desc: string;
  stealth: number;
  resistance: number;
  stage_speed: number;
  transmission: number;
  level: number;
  neutered?: BooleanLike;
  threshold_desc?: Record<string, string> | never[] | null;
};

type PandemicVirus = {
  name: string;
  can_rename?: BooleanLike;
  is_adv?: BooleanLike;
  symptoms?: PandemicSymptom[];
  resistance?: number;
  stealth?: number;
  stage_speed?: number;
  transmission?: number;
  index: number;
  agent: string;
  description: string;
  spread: string;
  cure: string;
};

type PandemicResistance = {
  id?: string;
  name?: string;
};

type PandemicData = {
  is_ready: BooleanLike;
  has_beaker: BooleanLike;
  beaker_empty?: BooleanLike;
  has_blood: BooleanLike;
  blood?: PandemicBlood;
  viruses?: PandemicVirus[];
  resistances?: PandemicResistance[];
};

const DiseaseRenameInput = ({
  index,
  name,
}: {
  index: number;
  name: string;
}) => {
  const { act } = useBackend<PandemicData>();
  const skipBlurRef = useRef(false);

  const submitRename = (value: string) => {
    const trimmed = value.trim();
    if (trimmed && trimmed !== name) {
      act('rename_disease', {
        index,
        name: trimmed,
      });
    }
  };

  return (
    <Input
      value={name}
      onEnter={(value) => {
        skipBlurRef.current = true;
        submitRename(value);
      }}
      onEscape={() => {
        skipBlurRef.current = true;
      }}
      onBlur={(value) => {
        if (skipBlurRef.current) {
          skipBlurRef.current = false;
          return;
        }
        submitRename(value);
      }}
    />
  );
};

export const PandemicBeakerDisplay = () => {
  const { act, data } = useBackend<PandemicData>();
  const { has_beaker, beaker_empty, has_blood, blood } = data;
  const cantEmpty = !has_beaker || Boolean(beaker_empty);

  return (
    <Section
      title="Beaker"
      buttons={
        <>
          <Button
            icon="times"
            color="bad"
            disabled={cantEmpty}
            onClick={() => act('empty_eject_beaker')}
          >
            Empty and Eject
          </Button>
          <Button
            icon="trash"
            disabled={cantEmpty}
            onClick={() => act('empty_beaker')}
          >
            Empty
          </Button>
          <Button
            icon="eject"
            disabled={!has_beaker}
            onClick={() => act('eject_beaker')}
          >
            Eject
          </Button>
        </>
      }
    >
      {has_beaker ? (
        !beaker_empty ? (
          has_blood ? (
            <LabeledList>
              <LabeledList.Item label="Blood DNA">
                {blood?.dna || 'Unknown'}
              </LabeledList.Item>
              <LabeledList.Item label="Blood Type">
                {blood?.type || 'Unknown'}
              </LabeledList.Item>
            </LabeledList>
          ) : (
            <Box color="bad">No blood detected</Box>
          )
        ) : (
          <Box color="bad">Beaker is empty</Box>
        )
      ) : (
        <NoticeBox>No beaker loaded</NoticeBox>
      )}
    </Section>
  );
};

export const PandemicDiseaseDisplay = () => {
  const { act, data } = useBackend<PandemicData>();
  const { is_ready } = data;
  const viruses = data.viruses || [];

  return (
    <>
      {viruses.map((virus) => {
        const symptoms = virus.symptoms || [];
        return (
          <Section
            key={virus.index}
            title={
              virus.can_rename ? (
                <DiseaseRenameInput index={virus.index} name={virus.name} />
              ) : (
                virus.name
              )
            }
            buttons={
              <Button
                icon="flask"
                disabled={!is_ready}
                onClick={() =>
                  act('create_culture_bottle', {
                    index: virus.index,
                  })
                }
              >
                Create culture bottle
              </Button>
            }
          >
            <Stack>
              <Stack.Item grow basis={0}>
                {virus.description}
              </Stack.Item>
              <Stack.Item grow basis={0}>
                <LabeledList>
                  <LabeledList.Item label="Agent">
                    {virus.agent}
                  </LabeledList.Item>
                  <LabeledList.Item label="Spread">
                    {virus.spread}
                  </LabeledList.Item>
                  <LabeledList.Item label="Possible Cure">
                    {virus.cure}
                  </LabeledList.Item>
                </LabeledList>
              </Stack.Item>
            </Stack>
            {!!virus.is_adv && (
              <>
                <Section title="Statistics">
                  <Stack>
                    <Stack.Item grow basis={0}>
                      <LabeledList>
                        <LabeledList.Item label="Resistance">
                          {virus.resistance}
                        </LabeledList.Item>
                        <LabeledList.Item label="Stealth">
                          {virus.stealth}
                        </LabeledList.Item>
                      </LabeledList>
                    </Stack.Item>
                    <Stack.Item grow basis={0}>
                      <LabeledList>
                        <LabeledList.Item label="Stage speed">
                          {virus.stage_speed}
                        </LabeledList.Item>
                        <LabeledList.Item label="Transmissibility">
                          {virus.transmission}
                        </LabeledList.Item>
                      </LabeledList>
                    </Stack.Item>
                  </Stack>
                </Section>
                <Section title="Symptoms">
                  {symptoms.map((symptom) => (
                    <Collapsible key={symptom.name} title={symptom.name}>
                      <Section>
                        <PandemicSymptomDisplay symptom={symptom} />
                      </Section>
                    </Collapsible>
                  ))}
                </Section>
              </>
            )}
          </Section>
        );
      })}
    </>
  );
};

export const PandemicSymptomDisplay = ({
  symptom,
}: {
  symptom: PandemicSymptom;
}) => {
  const {
    name,
    desc,
    stealth,
    resistance,
    stage_speed,
    transmission,
    level,
    neutered,
  } = symptom;
  const thresholds =
    symptom.threshold_desc && !Array.isArray(symptom.threshold_desc)
      ? Object.entries(symptom.threshold_desc).map(
          ([label, thresholdDesc]) => ({
            label,
            desc: thresholdDesc,
          }),
        )
      : [];

  return (
    <Section
      title={name}
      buttons={
        !!neutered && (
          <Box bold color="bad">
            Neutered
          </Box>
        )
      }
    >
      <Stack>
        <Stack.Item grow={2} basis={0}>
          {desc}
        </Stack.Item>
        <Stack.Item grow={1} basis={0}>
          <LabeledList>
            <LabeledList.Item label="Level">{level}</LabeledList.Item>
            <LabeledList.Item label="Resistance">{resistance}</LabeledList.Item>
            <LabeledList.Item label="Stealth">{stealth}</LabeledList.Item>
            <LabeledList.Item label="Stage Speed">
              {stage_speed}
            </LabeledList.Item>
            <LabeledList.Item label="Transmission">
              {transmission}
            </LabeledList.Item>
          </LabeledList>
        </Stack.Item>
      </Stack>
      {thresholds.length > 0 && (
        <Section title="Thresholds">
          <LabeledList>
            {thresholds.map((threshold) => (
              <LabeledList.Item key={threshold.label} label={threshold.label}>
                {threshold.desc}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
      )}
    </Section>
  );
};

export const PandemicAntibodyDisplay = () => {
  const { act, data } = useBackend<PandemicData>();
  const resistances = (data.resistances || []).filter(
    (resistance): resistance is { id: string; name: string } =>
      Boolean(resistance && resistance.id && resistance.name),
  );

  return (
    <Section title="Antibodies">
      {resistances.length > 0 ? (
        <LabeledList>
          {resistances.map((resistance) => (
            <LabeledList.Item key={resistance.id} label={resistance.name}>
              <Button
                icon="eye-dropper"
                disabled={!data.is_ready}
                onClick={() =>
                  act('create_vaccine_bottle', {
                    index: resistance.id,
                  })
                }
              >
                Create vaccine bottle
              </Button>
            </LabeledList.Item>
          ))}
        </LabeledList>
      ) : (
        <Box bold color="bad" mt={1}>
          No antibodies detected.
        </Box>
      )}
    </Section>
  );
};

export const Pandemic = () => {
  const { data } = useBackend<PandemicData>();

  return (
    <Window width={520} height={550}>
      <Window.Content scrollable>
        <PandemicBeakerDisplay />
        {!!data.has_blood && (
          <>
            <PandemicDiseaseDisplay />
            <PandemicAntibodyDisplay />
          </>
        )}
      </Window.Content>
    </Window>
  );
};
