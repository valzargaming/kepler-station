import { useState } from 'react';
import {
  Button,
  Dimmer,
  Flex,
  Icon,
  LabeledList,
  Section,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type CraftingRecipe = {
  name: string;
  ref: string;
  req_text: string;
  catalyst_text: string;
  tool_text: string;
};

type CraftingSubcategoryGroup = {
  has_subcats: BooleanLike;
  [subcategory: string]: CraftingRecipe[] | BooleanLike;
};

type CraftingRecipesMap = Record<
  string,
  CraftingRecipe[] | CraftingSubcategoryGroup
>;

type PersonalCraftingData = {
  busy?: BooleanLike;
  category?: string;
  subcategory?: string;
  display_craftable_only?: BooleanLike;
  display_compact?: BooleanLike;
  craftability?: Record<string, BooleanLike>;
  crafting_recipes?: CraftingRecipesMap | never[];
};

type FlatCategory = {
  key: string;
  name: string;
  category: string;
  subcategory: string;
};

type FlatRecipe = CraftingRecipe & {
  tabKey: string;
};

export const PersonalCrafting = () => {
  const { act, data } = useBackend<PersonalCraftingData>();
  const {
    busy,
    category: serverCategory,
    subcategory: serverSubcategory,
    display_craftable_only,
    display_compact,
  } = data;

  const craftingRecipes: CraftingRecipesMap =
    data.crafting_recipes && !Array.isArray(data.crafting_recipes)
      ? data.crafting_recipes
      : {};

  // Flatten categories and subcategories into tab entries
  const categories: FlatCategory[] = [];
  const recipes: FlatRecipe[] = [];

  for (const category of Object.keys(craftingRecipes)) {
    const entry = craftingRecipes[category];
    if (
      entry &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      'has_subcats' in entry
    ) {
      for (const subcategory of Object.keys(entry)) {
        if (subcategory === 'has_subcats') {
          continue;
        }
        const tabKey = `${category}:${subcategory}`;
        categories.push({
          key: tabKey,
          name: subcategory,
          category,
          subcategory,
        });
        const subRecipes = entry[subcategory];
        if (Array.isArray(subRecipes)) {
          for (const recipe of subRecipes) {
            recipes.push({
              ...recipe,
              tabKey,
            });
          }
        }
      }
      continue;
    }

    const tabKey = `${category}:`;
    categories.push({
      key: tabKey,
      name: category,
      category,
      subcategory: '',
    });
    if (Array.isArray(entry)) {
      for (const recipe of entry) {
        recipes.push({
          ...recipe,
          tabKey,
        });
      }
    }
  }

  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const serverTabKey = serverCategory
    ? `${serverCategory}:${serverSubcategory || ''}`
    : null;
  const activeTab =
    (selectedTab && categories.some((cat) => cat.key === selectedTab)
      ? selectedTab
      : null) ||
    (serverTabKey && categories.some((cat) => cat.key === serverTabKey)
      ? serverTabKey
      : null) ||
    categories[0]?.key ||
    null;

  const shownRecipes = recipes.filter((recipe) => recipe.tabKey === activeTab);

  return (
    <Window title="Crafting Menu" width={700} height={800}>
      <Window.Content scrollable>
        {!!busy && (
          <Dimmer fontSize="32px">
            <Icon name="cog" spin />
            {' Crafting...'}
          </Dimmer>
        )}
        <Section
          title="Personal Crafting"
          buttons={
            <>
              <Button.Checkbox
                checked={display_compact}
                onClick={() => act('toggle_compact')}
              >
                Compact
              </Button.Checkbox>
              <Button.Checkbox
                checked={display_craftable_only}
                onClick={() => act('toggle_recipes')}
              >
                Craftable Only
              </Button.Checkbox>
            </>
          }
        >
          <Flex>
            <Flex.Item>
              <Tabs vertical>
                {categories.map((category) => (
                  <Tabs.Tab
                    key={category.key}
                    selected={category.key === activeTab}
                    onClick={() => {
                      setSelectedTab(category.key);
                      act('set_category', {
                        category: category.category,
                        subcategory: category.subcategory,
                      });
                    }}
                  >
                    {category.name}
                  </Tabs.Tab>
                ))}
              </Tabs>
            </Flex.Item>
            <Flex.Item grow={1} basis={0}>
              <CraftingList craftables={shownRecipes} />
            </Flex.Item>
          </Flex>
        </Section>
      </Window.Content>
    </Window>
  );
};

const CraftingList = ({ craftables }: { craftables: FlatRecipe[] }) => {
  const { act, data } = useBackend<PersonalCraftingData>();
  const { craftability = {}, display_compact, display_craftable_only } = data;

  const visibleCraftables = display_craftable_only
    ? craftables.filter((craftable) => Boolean(craftability[craftable.ref]))
    : craftables;

  if (display_compact) {
    return (
      <LabeledList>
        {visibleCraftables.map((craftable) => (
          <LabeledList.Item
            key={craftable.ref}
            label={craftable.name}
            className="candystripe"
            buttons={
              <Button
                icon="cog"
                disabled={!craftability[craftable.ref]}
                tooltip={
                  craftable.tool_text
                    ? `Tools needed: ${craftable.tool_text}`
                    : undefined
                }
                tooltipPosition="left"
                onClick={() =>
                  act('make', {
                    recipe: craftable.ref,
                  })
                }
              >
                Craft
              </Button>
            }
          >
            {craftable.req_text}
          </LabeledList.Item>
        ))}
      </LabeledList>
    );
  }

  return (
    <>
      {visibleCraftables.map((craftable) => (
        <Section
          key={craftable.ref}
          title={craftable.name}
          buttons={
            <Button
              icon="cog"
              disabled={!craftability[craftable.ref]}
              onClick={() =>
                act('make', {
                  recipe: craftable.ref,
                })
              }
            >
              Craft
            </Button>
          }
        >
          <LabeledList>
            {!!craftable.req_text && (
              <LabeledList.Item label="Required">
                {craftable.req_text}
              </LabeledList.Item>
            )}
            {!!craftable.catalyst_text && (
              <LabeledList.Item label="Catalyst">
                {craftable.catalyst_text}
              </LabeledList.Item>
            )}
            {!!craftable.tool_text && (
              <LabeledList.Item label="Tools">
                {craftable.tool_text}
              </LabeledList.Item>
            )}
          </LabeledList>
        </Section>
      ))}
    </>
  );
};
