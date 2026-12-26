import { useState } from 'react';
import {
  Box,
  Button,
  ColorBox,
  LabeledList,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike, classes } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type PipePreview = {
  selected: BooleanLike;
  dir: string;
  dir_name: string;
  icon_state: string;
  flipped: BooleanLike;
};

type PreviewRow = {
  previews?: PipePreview[];
};

type PipeRecipe = {
  pipe_name: string;
  pipe_index: number;
  selected: BooleanLike;
  all_layers?: BooleanLike;
};

type PipeCategory = {
  cat_name: string;
  recipes?: PipeRecipe[];
};

type RapidPipeDispenserData = {
  category?: number;
  piping_layer?: number;
  ducting_layer?: number;
  preview_rows?: PreviewRow[];
  categories?: PipeCategory[];
  selected_color?: string;
  paint_colors?: Record<string, string>;
  mode?: number;
};

const ROOT_CATEGORIES = ['Atmospherics', 'Disposals', 'Transit Tubes'] as const;

const ICON_BY_CATEGORY_NAME: Record<string, string> = {
  Atmospherics: 'wrench',
  Disposals: 'trash-alt',
  'Transit Tubes': 'bus',
  Pipes: 'grip-lines',
  'Disposal Pipes': 'grip-lines',
  Devices: 'microchip',
  'Heat Exchange': 'thermometer-half',
  'Station Equipment': 'microchip',
};

const PAINT_COLORS: Record<string, string> = {
  grey: '#bbbbbb',
  amethyst: '#a365ff',
  blue: '#4466ff',
  brown: '#b26438',
  cyan: '#48eae8',
  dark: '#808080',
  green: '#1edd00',
  orange: '#ffa030',
  purple: '#b535ea',
  red: '#ff3333',
  violet: '#6e00f6',
  yellow: '#ffce26',
};

const TOOLS = [
  {
    name: 'Dispense',
    bitmask: 1,
  },
  {
    name: 'Connect',
    bitmask: 2,
  },
  {
    name: 'Destroy',
    bitmask: 4,
  },
  {
    name: 'Paint',
    bitmask: 8,
  },
] as const;

export const RapidPipeDispenser = () => {
  const { act, data } = useBackend<RapidPipeDispenserData>();
  const {
    category: rootCategoryIndex = 0,
    categories = [],
    selected_color = 'grey',
    piping_layer = 2,
    mode = 0,
  } = data;

  const previews = (data.preview_rows || []).flatMap(
    (row) => row.previews || [],
  );
  const [categoryName, setCategoryName] = useState<string | undefined>(
    undefined,
  );
  const shownCategory =
    categories.find((category) => category.cat_name === categoryName) ||
    categories[0];

  return (
    <Window width={425} height={515}>
      <Window.Content scrollable>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Category">
              {ROOT_CATEGORIES.map((name, i) => (
                <Button
                  key={name}
                  selected={rootCategoryIndex === i}
                  icon={ICON_BY_CATEGORY_NAME[name]}
                  color="transparent"
                  onClick={() => act('category', { category: i })}
                >
                  {name}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Modes">
              {TOOLS.map((tool) => (
                <Button.Checkbox
                  key={tool.bitmask}
                  checked={Boolean(mode & tool.bitmask)}
                  onClick={() =>
                    act('mode', {
                      mode: tool.bitmask,
                    })
                  }
                >
                  {tool.name}
                </Button.Checkbox>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Color">
              <Box
                inline
                width="64px"
                color={
                  PAINT_COLORS[selected_color] ||
                  data.paint_colors?.[selected_color]
                }
              >
                {selected_color}
              </Box>
              {Object.keys(PAINT_COLORS).map((colorName) => (
                <ColorBox
                  key={colorName}
                  ml={1}
                  color={PAINT_COLORS[colorName]}
                  style={{ cursor: 'pointer' }}
                  onClick={() =>
                    act('color', {
                      paint_color: colorName,
                    })
                  }
                />
              ))}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Stack>
          <Stack.Item>
            <Section>
              {rootCategoryIndex === 0 && (
                <Box mb={1}>
                  {[1, 2, 3, 4, 5].map((layer) => (
                    <Button.Checkbox
                      key={layer}
                      fluid
                      checked={layer === piping_layer}
                      onClick={() =>
                        act('piping_layer', {
                          piping_layer: layer,
                        })
                      }
                    >
                      {`Layer ${layer}`}
                    </Button.Checkbox>
                  ))}
                </Box>
              )}
              <Box width="108px">
                {previews.map((preview) => (
                  <Button
                    key={`${preview.dir}-${preview.flipped ? 1 : 0}`}
                    tooltip={preview.dir_name}
                    selected={preview.selected}
                    style={{
                      width: '48px',
                      height: '48px',
                      padding: 0,
                    }}
                    onClick={() =>
                      act('setdir', {
                        dir: preview.dir,
                        flipped: preview.flipped ? 1 : 0,
                      })
                    }
                  >
                    <Box
                      className={classes([
                        'pipes32x32',
                        `${preview.dir}-${preview.icon_state}`,
                      ])}
                      style={{
                        transform: 'scale(1.5) translate(17%, 17%)',
                      }}
                    />
                  </Button>
                ))}
              </Box>
            </Section>
          </Stack.Item>
          <Stack.Item grow>
            <Section>
              <Tabs fluid>
                {categories.map((category) => (
                  <Tabs.Tab
                    key={category.cat_name}
                    icon={ICON_BY_CATEGORY_NAME[category.cat_name]}
                    selected={category.cat_name === shownCategory?.cat_name}
                    onClick={() => setCategoryName(category.cat_name)}
                  >
                    {category.cat_name}
                  </Tabs.Tab>
                ))}
              </Tabs>
              {shownCategory &&
                (shownCategory.recipes || []).map((recipe) => (
                  <Button.Checkbox
                    key={recipe.pipe_index}
                    fluid
                    ellipsis
                    checked={recipe.selected}
                    tooltip={recipe.pipe_name}
                    onClick={() =>
                      act('pipe_type', {
                        pipe_type: recipe.pipe_index,
                        category: shownCategory.cat_name,
                      })
                    }
                  >
                    {recipe.pipe_name}
                  </Button.Checkbox>
                ))}
            </Section>
          </Stack.Item>
        </Stack>
      </Window.Content>
    </Window>
  );
};
