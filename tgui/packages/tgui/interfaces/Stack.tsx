import { ReactNode, useState } from 'react';
import {
  Box,
  Button,
  Collapsible,
  Input,
  NoticeBox,
  Section,
  Table,
} from 'tgui-core/components';
import { createSearch } from 'tgui-core/string';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type StackRecipe = {
  res_amount: number;
  max_res_amount: number;
  req_amount: number;
  ref: string;
};

type StackRecipeMap = {
  [title: string]: StackRecipe | StackRecipeMap;
};

type StackData = {
  amount?: number;
  recipes?: StackRecipeMap | never[];
};

const isStackRecipe = (
  entry: StackRecipe | StackRecipeMap,
): entry is StackRecipe =>
  typeof entry === 'object' &&
  entry !== null &&
  typeof (entry as StackRecipe).ref === 'string';

const filterRecipes = (
  recipes: StackRecipeMap,
  testSearch: (item: string) => boolean,
): StackRecipeMap => {
  const filtered: StackRecipeMap = {};
  for (const title of Object.keys(recipes)) {
    const entry = recipes[title];
    if (testSearch(title)) {
      filtered[title] = entry;
    } else if (!isStackRecipe(entry)) {
      const nested = filterRecipes(entry, testSearch);
      if (Object.keys(nested).length > 0) {
        filtered[title] = nested;
      }
    }
  }
  return filtered;
};

export const Stack = () => {
  const { data } = useBackend<StackData>();
  const amount = data.amount ?? 0;
  const recipes: StackRecipeMap =
    data.recipes && !Array.isArray(data.recipes) ? data.recipes : {};

  const [searchText, setSearchText] = useState('');
  const searchActive = searchText.length > 0;
  const testSearch = createSearch<string>(searchText, (item) => item);

  const items = searchActive ? filterRecipes(recipes, testSearch) : recipes;
  const height = Math.max(94 + Object.keys(recipes).length * 26, 250);

  return (
    <Window width={400} height={Math.min(height, 500)}>
      <Window.Content scrollable>
        <Section
          title={`Amount: ${amount}`}
          buttons={
            <>
              Search
              <Input
                autoFocus
                value={searchText}
                onChange={(value) => setSearchText(value)}
                mx={1}
              />
            </>
          }
        >
          {Object.keys(items).length === 0 ? (
            <NoticeBox>No recipes found.</NoticeBox>
          ) : (
            <RecipeList recipes={items} searchActive={searchActive} />
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};

const RecipeList = ({
  recipes,
  searchActive,
}: {
  recipes: StackRecipeMap;
  searchActive: boolean;
}) => {
  const sortedKeys = Object.keys(recipes).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  );

  return (
    <>
      {sortedKeys.map((title) => {
        const entry = recipes[title];
        if (!isStackRecipe(entry)) {
          return (
            <Collapsible
              key={`${title}-${searchActive ? 'search' : 'browse'}`}
              ml={1}
              color="label"
              title={title}
              open={searchActive}
            >
              <Box ml={1}>
                <RecipeList recipes={entry} searchActive={searchActive} />
              </Box>
            </Collapsible>
          );
        }
        return <Recipe key={entry.ref} title={title} recipe={entry} />;
      })}
    </>
  );
};

const buildMultiplier = (recipe: StackRecipe, amount: number) => {
  if (recipe.req_amount <= 0 || recipe.req_amount > amount) {
    return 0;
  }

  return Math.floor(amount / recipe.req_amount);
};

const Multipliers = ({
  recipe,
  maxM,
}: {
  recipe: StackRecipe;
  maxM: number;
}) => {
  const { act } = useBackend<StackData>();
  const multipliers = [5, 10, 25];
  const buttons: ReactNode[] = [];

  for (const multiplier of multipliers) {
    if (maxM >= multiplier) {
      buttons.push(
        <Button
          key={multiplier}
          onClick={() =>
            act('make', {
              ref: recipe.ref,
              multiplier,
            })
          }
        >
          {`${multiplier * recipe.res_amount}x`}
        </Button>,
      );
    }
  }

  if (multipliers.indexOf(maxM) === -1) {
    buttons.push(
      <Button
        key={maxM}
        onClick={() =>
          act('make', {
            ref: recipe.ref,
            multiplier: maxM,
          })
        }
      >
        {`${maxM * recipe.res_amount}x`}
      </Button>,
    );
  }

  return buttons;
};

const Recipe = ({ recipe, title }: { recipe: StackRecipe; title: string }) => {
  const { act, data } = useBackend<StackData>();
  const amount = data.amount ?? 0;
  const { res_amount, max_res_amount, req_amount, ref } = recipe;

  let buttonName = `${title} (${req_amount} sheet${req_amount > 1 ? 's' : ''})`;
  if (res_amount > 1) {
    buttonName = `${res_amount}x ${buttonName}`;
  }

  const maxMultiplier = buildMultiplier(recipe, amount);
  const maxM =
    res_amount > 0
      ? Math.min(maxMultiplier, Math.floor(max_res_amount / res_amount))
      : 0;

  return (
    <Box mb={1}>
      <Table>
        <Table.Row>
          <Table.Cell>
            <Button
              fluid
              disabled={!maxMultiplier}
              icon="wrench"
              onClick={() =>
                act('make', {
                  ref,
                  multiplier: 1,
                })
              }
            >
              {buttonName}
            </Button>
          </Table.Cell>
          {max_res_amount > 1 && maxM > 1 && (
            <Table.Cell collapsing>
              <Multipliers recipe={recipe} maxM={maxM} />
            </Table.Cell>
          )}
        </Table.Row>
      </Table>
    </Box>
  );
};
