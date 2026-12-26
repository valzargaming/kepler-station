import { Button, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type KnownLanguage = {
  name: string;
  desc: string;
  key: string;
  is_default?: BooleanLike;
  can_speak?: BooleanLike;
  can_understand?: BooleanLike;
};

type UnknownLanguage = {
  name: string;
  desc: string;
  key: string;
  shadow?: BooleanLike;
  can_speak?: BooleanLike;
};

type LanguageMenuData = {
  admin_mode?: BooleanLike;
  is_living?: BooleanLike;
  omnitongue?: BooleanLike;
  languages?: KnownLanguage[];
  unknown_languages?: UnknownLanguage[];
};

export const LanguageMenu = () => {
  const { act, data } = useBackend<LanguageMenuData>();
  const {
    admin_mode,
    is_living,
    omnitongue,
    languages = [],
    unknown_languages = [],
  } = data;

  return (
    <Window title="Language Menu" width={700} height={600}>
      <Window.Content scrollable>
        <Section title="Known Languages">
          <LabeledList>
            {languages.map((language) => (
              <LabeledList.Item
                key={language.name}
                label={language.name}
                buttons={
                  <>
                    {!!is_living && (
                      <Button
                        disabled={!language.can_speak}
                        selected={language.is_default}
                        onClick={() =>
                          act('select_default', {
                            language_name: language.name,
                          })
                        }
                      >
                        {language.is_default
                          ? 'Default Language'
                          : 'Select as Default'}
                      </Button>
                    )}
                    {!!admin_mode && (
                      <>
                        <Button
                          onClick={() =>
                            act('grant_language', {
                              language_name: language.name,
                            })
                          }
                        >
                          Grant
                        </Button>
                        <Button
                          onClick={() =>
                            act('remove_language', {
                              language_name: language.name,
                            })
                          }
                        >
                          Remove
                        </Button>
                      </>
                    )}
                  </>
                }
              >
                {language.desc} Key: ,{language.key}{' '}
                {language.can_understand
                  ? 'Can understand.'
                  : 'Cannot understand.'}{' '}
                {language.can_speak ? 'Can speak.' : 'Cannot speak.'}
              </LabeledList.Item>
            ))}
          </LabeledList>
        </Section>
        {!!admin_mode && (
          <Section
            title="Unknown Languages"
            buttons={
              <Button
                selected={omnitongue}
                onClick={() => act('toggle_omnitongue')}
              >
                {`Omnitongue ${omnitongue ? 'Enabled' : 'Disabled'}`}
              </Button>
            }
          >
            <LabeledList>
              {unknown_languages.map((language) => (
                <LabeledList.Item
                  key={language.name}
                  label={language.name}
                  buttons={
                    <Button
                      onClick={() =>
                        act('grant_language', {
                          language_name: language.name,
                        })
                      }
                    >
                      Grant
                    </Button>
                  }
                >
                  {language.desc} Key: ,{language.key}{' '}
                  {!!language.shadow && '(gained from mob) '}
                  {language.can_speak ? 'Can speak.' : 'Cannot speak.'}
                </LabeledList.Item>
              ))}
            </LabeledList>
          </Section>
        )}
      </Window.Content>
    </Window>
  );
};
