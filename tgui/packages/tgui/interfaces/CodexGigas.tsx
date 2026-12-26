import { Button, LabeledList, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

const PREFIXES = [
  'Dark',
  'Hellish',
  'Fallen',
  'Fiery',
  'Sinful',
  'Blood',
  'Fluffy',
];

const TITLES = [
  'Lord',
  'Prelate',
  'Count',
  'Viscount',
  'Vizier',
  'Elder',
  'Adept',
];

const NAMES = [
  'hal',
  've',
  'odr',
  'neit',
  'ci',
  'quon',
  'mya',
  'folth',
  'wren',
  'geyr',
  'hil',
  'niet',
  'twou',
  'phi',
  'coa',
];

const SUFFIXES = [
  'the Red',
  'the Soulless',
  'the Master',
  'the Lord of all things',
  'Jr.',
];

type CodexGigasData = {
  name?: string;
  currentSection?: number;
};

export const CodexGigas = () => {
  const { act, data } = useBackend<CodexGigasData>();
  const { name = '', currentSection = 1 } = data;

  return (
    <Window width={450} height={450}>
      <Window.Content>
        <Section>
          {name}
          <LabeledList>
            <LabeledList.Item label="Prefix">
              {PREFIXES.map((prefix) => (
                <Button
                  key={prefix.toLowerCase()}
                  disabled={currentSection !== 1}
                  onClick={() => act(prefix + ' ')}
                >
                  {prefix}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Title">
              {TITLES.map((title) => (
                <Button
                  key={title.toLowerCase()}
                  disabled={currentSection > 2}
                  onClick={() => act(title + ' ')}
                >
                  {title}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Name">
              {NAMES.map((syllable) => (
                <Button
                  key={syllable.toLowerCase()}
                  disabled={currentSection > 4}
                  onClick={() => act(syllable)}
                >
                  {syllable}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Suffix">
              {SUFFIXES.map((suffix) => (
                <Button
                  key={suffix.toLowerCase()}
                  disabled={currentSection !== 4}
                  onClick={() => act(' ' + suffix)}
                >
                  {suffix}
                </Button>
              ))}
            </LabeledList.Item>
            <LabeledList.Item label="Submit">
              <Button
                disabled={currentSection < 4}
                onClick={() => act('search')}
              >
                Search
              </Button>
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
