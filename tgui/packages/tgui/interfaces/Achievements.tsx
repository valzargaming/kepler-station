import { useState } from 'react';
import { Box, Icon, Stack, Table, Tabs } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AchievementItem = {
  name: string;
  desc: string;
  category: string;
  icon_class: string;
  value: number | BooleanLike;
  score: BooleanLike;
};

type HighScoreEntry = {
  name: string;
  scores?: Record<string, number> | [];
};

type AchievementsData = {
  categories?: string[];
  achievements?: AchievementItem[];
  highscore?: HighScoreEntry[];
  user_ckey?: string;
  user_key?: string;
};

export const Achievements = () => {
  const { data } = useBackend<AchievementsData>();
  const categories = Array.isArray(data.categories) ? data.categories : [];
  const allAchievements = Array.isArray(data.achievements)
    ? data.achievements
    : [];
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(
    categories[0],
  );
  const activeCategory = selectedCategory ?? categories[0] ?? 'High Scores';
  const achievements = allAchievements.filter(
    (item) => item.category === activeCategory,
  );

  return (
    <Window title="Achievements" width={540} height={680}>
      <Window.Content scrollable>
        <Tabs>
          {categories.map((category) => (
            <Tabs.Tab
              key={category}
              selected={activeCategory === category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </Tabs.Tab>
          ))}
          <Tabs.Tab
            selected={activeCategory === 'High Scores'}
            onClick={() => setSelectedCategory('High Scores')}
          >
            High Scores
          </Tabs.Tab>
        </Tabs>
        {activeCategory === 'High Scores' ? (
          <HighScoreTable />
        ) : (
          <AchievementTable achievements={achievements} />
        )}
      </Window.Content>
    </Window>
  );
};

const AchievementTable = ({
  achievements,
}: {
  achievements: AchievementItem[];
}) => {
  return (
    <Table>
      {achievements.map((achievement) => (
        <Achievement key={achievement.name} achievement={achievement} />
      ))}
    </Table>
  );
};

const Achievement = ({ achievement }: { achievement: AchievementItem }) => {
  const { name, desc, icon_class, value, score } = achievement;
  const numericValue = typeof value === 'number' ? value : value ? 1 : 0;

  return (
    <Table.Row>
      <Table.Cell collapsing>
        <Box m={1} className={icon_class} />
      </Table.Cell>
      <Table.Cell verticalAlign="top">
        <h1>{name}</h1>
        {desc}
        {score ? (
          <Box color={numericValue > 0 ? 'good' : 'bad'}>
            {numericValue > 0 ? `Earned ${numericValue} times` : 'Locked'}
          </Box>
        ) : (
          <Box color={value ? 'good' : 'bad'}>
            {value ? 'Unlocked' : 'Locked'}
          </Box>
        )}
      </Table.Cell>
    </Table.Row>
  );
};

const HighScoreTable = () => {
  const { data } = useBackend<AchievementsData>();
  const highscores = Array.isArray(data.highscore) ? data.highscore : [];
  const userCkey = data.user_ckey || data.user_key;
  const [highScoreIndex, setHighScoreIndex] = useState(0);
  const highscore = highscores[highScoreIndex] ?? highscores[0];

  if (!highscore) {
    return null;
  }

  const rawScores =
    highscore.scores && !Array.isArray(highscore.scores)
      ? highscore.scores
      : {};
  const scores = Object.keys(rawScores).map((key) => ({
    ckey: key,
    value: rawScores[key],
  }));

  return (
    <Stack>
      <Stack.Item>
        <Tabs vertical>
          {highscores.map((entry, index) => (
            <Tabs.Tab
              key={entry.name}
              selected={highScoreIndex === index}
              onClick={() => setHighScoreIndex(index)}
            >
              {entry.name}
            </Tabs.Tab>
          ))}
        </Tabs>
      </Stack.Item>
      <Stack.Item grow basis={0}>
        <Table>
          <Table.Row header>
            <Table.Cell textAlign="center">#</Table.Cell>
            <Table.Cell textAlign="center">Key</Table.Cell>
            <Table.Cell textAlign="center">Score</Table.Cell>
          </Table.Row>
          {scores.map((score, index) => (
            <Table.Row key={score.ckey} className="candystripe" m={2}>
              <Table.Cell color="label" textAlign="center">
                {index + 1}
              </Table.Cell>
              <Table.Cell
                color={score.ckey === userCkey ? 'green' : undefined}
                textAlign="center"
              >
                {index === 0 && <Icon name="crown" color="yellow" mr={2} />}
                {score.ckey}
                {index === 0 && <Icon name="crown" color="yellow" ml={2} />}
              </Table.Cell>
              <Table.Cell textAlign="center">{score.value}</Table.Cell>
            </Table.Row>
          ))}
        </Table>
      </Stack.Item>
    </Stack>
  );
};
