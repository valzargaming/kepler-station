import { Box, Button, Icon, Section, Stack } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type OutfitSlotKey =
  | 'head'
  | 'glasses'
  | 'ears'
  | 'neck'
  | 'mask'
  | 'uniform'
  | 'suit'
  | 'gloves'
  | 'suit_store'
  | 'back'
  | 'id'
  | 'belt'
  | 'l_hand'
  | 'r_hand'
  | 'shoes'
  | 'l_pocket'
  | 'r_pocket';

type OutfitSlotItem = {
  path?: string;
  name?: string;
  desc?: string;
  sprite?: string;
};

type OutfitRecord = {
  name?: string;
} & Partial<Record<OutfitSlotKey, OutfitSlotItem | null>>;

type OutfitEditorData = {
  outfit?: OutfitRecord | [];
  saveable?: BooleanLike;
  dummy64?: string;
};

export const OutfitEditor = () => {
  const { act, data } = useBackend<OutfitEditorData>();
  const { saveable, dummy64 } = data;
  const outfit: OutfitRecord =
    data.outfit && !Array.isArray(data.outfit) ? data.outfit : {};

  return (
    <Window width={380} height={600}>
      <Window.Content>
        {!!dummy64 && (
          <img
            alt=""
            src={`data:image/jpeg;base64,${dummy64}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0.5,
              paddingTop: '3em',
              paddingBottom: '3em',
              imageRendering: 'pixelated',
              pointerEvents: 'none',
            }}
          />
        )}
        <Section
          fill
          title={
            <Stack>
              <Stack.Item
                grow
                style={{
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                }}
              >
                <Button
                  ml={0.5}
                  color="transparent"
                  icon="pencil-alt"
                  tooltip="Rename this outfit"
                  tooltipPosition="bottom-start"
                  onClick={() => act('rename', {})}
                />
                {outfit.name}
              </Stack.Item>
              <Stack.Item align="end" shrink={0}>
                <Button
                  color="transparent"
                  icon="info"
                  tooltip="Ctrl-click a button to select *any* item instead of what will probably fit in that slot."
                  tooltipPosition="bottom-end"
                />
                <Button
                  icon="code"
                  tooltip="Edit this outfit on a VV window"
                  tooltipPosition="bottom-end"
                  onClick={() => act('vv')}
                />
                <Button
                  color={saveable ? undefined : 'bad'}
                  icon={saveable ? 'save' : 'trash-alt'}
                  tooltip={
                    saveable
                      ? 'Save this outfit to the custom outfit list'
                      : 'Remove this outfit from the custom outfit list'
                  }
                  tooltipPosition="bottom-end"
                  onClick={() => act(saveable ? 'save' : 'delete')}
                />
              </Stack.Item>
            </Stack>
          }
        >
          <Box textAlign="center">
            <Stack mb={2}>
              <OutfitSlot name="Headgear" icon="hard-hat" slot="head" />
              <OutfitSlot name="Glasses" icon="glasses" slot="glasses" />
              <OutfitSlot name="Ears" icon="headphones-alt" slot="ears" />
            </Stack>
            <Stack mb={2}>
              <OutfitSlot name="Neck" icon="stethoscope" slot="neck" />
              <OutfitSlot name="Mask" icon="theater-masks" slot="mask" />
            </Stack>
            <Stack mb={2}>
              <OutfitSlot name="Uniform" icon="tshirt" slot="uniform" />
              <OutfitSlot name="Suit" icon="user-tie" slot="suit" />
              <OutfitSlot name="Gloves" icon="mitten" slot="gloves" />
            </Stack>
            <Stack mb={2}>
              <OutfitSlot
                name="Suit Storage"
                icon="briefcase-medical"
                slot="suit_store"
              />
              <OutfitSlot name="Back" icon="shopping-bag" slot="back" />
              <OutfitSlot name="ID" icon="id-card-o" slot="id" />
            </Stack>
            <Stack mb={2}>
              <OutfitSlot name="Belt" icon="band-aid" slot="belt" />
              <OutfitSlot name="Left Hand" icon="hand-paper" slot="l_hand" />
              <OutfitSlot name="Right Hand" icon="hand-paper" slot="r_hand" />
            </Stack>
            <Stack mb={2}>
              <OutfitSlot name="Shoes" icon="socks" slot="shoes" />
              <OutfitSlot
                name="Left Pocket"
                icon="envelope-open-o"
                iconRot={180}
                slot="l_pocket"
              />
              <OutfitSlot
                name="Right Pocket"
                icon="envelope-open-o"
                iconRot={180}
                slot="r_pocket"
              />
            </Stack>
          </Box>
        </Section>
      </Window.Content>
    </Window>
  );
};

type OutfitSlotProps = {
  name: string;
  icon: string;
  iconRot?: number;
  slot: OutfitSlotKey;
};

const OutfitSlot = ({ name, icon, iconRot, slot }: OutfitSlotProps) => {
  const { act, data } = useBackend<OutfitEditorData>();
  const outfit: OutfitRecord =
    data.outfit && !Array.isArray(data.outfit) ? data.outfit : {};
  const rawItem = outfit[slot];
  const currItem =
    rawItem && typeof rawItem === 'object' && !Array.isArray(rawItem)
      ? rawItem
      : null;

  return (
    <Stack.Item grow basis={0}>
      <Button
        fluid
        height={2}
        bold
        onClick={(e) => act(e.ctrlKey ? 'ctrlClick' : 'click', { slot })}
      >
        <Icon name={icon} rotation={iconRot} mr={0.5} />
        {name}
      </Button>
      <Box height="32px" position="relative">
        {!!currItem?.sprite && (
          <>
            <img
              alt={currItem.name || ''}
              src={`data:image/jpeg;base64,${currItem.sprite}`}
              title={currItem.desc}
              style={{
                imageRendering: 'pixelated',
              }}
            />
            <Icon
              position="absolute"
              name="times"
              color="label"
              style={{ cursor: 'pointer' }}
              onClick={() => act('clear', { slot })}
            />
          </>
        )}
      </Box>
      <Box color="label">
        <div
          style={{
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
          }}
          title={currItem?.path}
        >
          {currItem?.name || 'Empty'}
        </div>
      </Box>
    </Stack.Item>
  );
};
