import { Button, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type IgnoreEntry = {
  key: string;
  enabled: BooleanLike;
  desc: string;
};

type NotificationPreferencesData = {
  ignore?: IgnoreEntry[];
};

export const NotificationPreferences = () => {
  const { act, data } = useBackend<NotificationPreferencesData>();
  const ignores = [...(data.ignore || [])].sort((a, b) =>
    a.desc.toLowerCase().localeCompare(b.desc.toLowerCase()),
  );

  return (
    <Window title="Notification Preferences" width={270} height={360}>
      <Window.Content scrollable>
        <Section title="Ghost Role Notifications">
          {ignores.map((ignore) => (
            <Button
              fluid
              key={ignore.key}
              icon={ignore.enabled ? 'times' : 'check'}
              color={ignore.enabled ? 'bad' : 'good'}
              onClick={() => act('toggle_ignore', { key: ignore.key })}
            >
              {ignore.desc}
            </Button>
          ))}
        </Section>
      </Window.Content>
    </Window>
  );
};
