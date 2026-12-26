import {
  Box,
  Button,
  Flex,
  NumberInput,
  ProgressBar,
  Section,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PhotocopierData = {
  isAI?: BooleanLike;
  has_toner?: BooleanLike;
  has_item?: BooleanLike;
  max_toner?: number;
  current_toner?: number;
  color_mode?: string;
  is_photo?: BooleanLike;
  num_copies?: number;
  has_enough_toner?: BooleanLike;
  can_AI_print?: BooleanLike;
};

export const Photocopier = () => {
  const { data } = useBackend<PhotocopierData>();
  const { isAI, has_toner, has_item } = data;

  return (
    <Window title="Photocopier" width={240} height={isAI ? 309 : 234}>
      <Window.Content>
        {has_toner ? (
          <Toner />
        ) : (
          <Section title="Toner">
            <Box color="average">No inserted toner cartridge.</Box>
          </Section>
        )}
        {has_item ? (
          <Options />
        ) : (
          <Section title="Options">
            <Box color="average">No inserted item.</Box>
          </Section>
        )}
        {!!isAI && <AIOptions />}
      </Window.Content>
    </Window>
  );
};

const Toner = () => {
  const { act, data } = useBackend<PhotocopierData>();
  const { has_toner } = data;
  const maxToner = data.max_toner ?? 1;
  const currentToner = data.current_toner ?? 0;

  const averageToner = maxToner * 0.66;
  const badToner = maxToner * 0.33;

  return (
    <Section
      title="Toner"
      buttons={
        <Button
          disabled={!has_toner}
          onClick={() => act('remove_toner')}
          icon="eject"
        >
          Eject
        </Button>
      }
    >
      <ProgressBar
        ranges={{
          good: [averageToner, maxToner],
          average: [badToner, averageToner],
          bad: [0, badToner],
        }}
        value={currentToner}
        minValue={0}
        maxValue={maxToner}
      />
    </Section>
  );
};

const Options = () => {
  const { act, data } = useBackend<PhotocopierData>();
  const { color_mode, is_photo, has_enough_toner } = data;
  const numCopies = data.num_copies ?? 1;

  return (
    <Section title="Options">
      <Flex>
        <Flex.Item mt={0.4} width={11} color="label">
          Make copies:
        </Flex.Item>
        <Flex.Item>
          <NumberInput
            animated
            tickWhileDragging
            width={2.6}
            height={1.65}
            step={1}
            stepPixelSize={8}
            minValue={1}
            maxValue={10}
            value={numCopies}
            onChange={(value) =>
              act('set_copies', {
                num_copies: value,
              })
            }
          />
        </Flex.Item>
        <Flex.Item>
          <Button
            ml={0.2}
            icon="copy"
            textAlign="center"
            disabled={!has_enough_toner}
            onClick={() => act('make_copy')}
          >
            Copy
          </Button>
        </Flex.Item>
      </Flex>
      {!!is_photo && (
        <Flex mt={0.5}>
          <Flex.Item mr={0.4} width="50%">
            <Button
              fluid
              textAlign="center"
              selected={color_mode === 'Greyscale'}
              onClick={() =>
                act('color_mode', {
                  mode: 'Greyscale',
                })
              }
            >
              Greyscale
            </Button>
          </Flex.Item>
          <Flex.Item ml={0.4} width="50%">
            <Button
              fluid
              textAlign="center"
              selected={color_mode === 'Color'}
              onClick={() =>
                act('color_mode', {
                  mode: 'Color',
                })
              }
            >
              Color
            </Button>
          </Flex.Item>
        </Flex>
      )}
      <Button
        mt={0.5}
        textAlign="center"
        icon="reply"
        fluid
        onClick={() => act('remove')}
      >
        Remove item
      </Button>
    </Section>
  );
};

const AIOptions = () => {
  const { act, data } = useBackend<PhotocopierData>();
  const { can_AI_print } = data;

  return (
    <Section title="AI Options">
      <Box>
        <Button
          fluid
          icon="images"
          textAlign="center"
          disabled={!can_AI_print}
          onClick={() => act('ai_photo')}
        >
          Print photo from database
        </Button>
      </Box>
    </Section>
  );
};
