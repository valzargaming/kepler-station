import { Button, Input, LabeledList, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AutomatedAnnouncementData = {
  arrival?: string;
  arrivalToggle?: BooleanLike;
  newhead?: string;
  newheadToggle?: BooleanLike;
};

const TOOLTIP_TEXT =
  '%PERSON will be replaced with their name. %RANK with their job.';

export const AutomatedAnnouncement = () => {
  const { act, data } = useBackend<AutomatedAnnouncementData>();
  const { arrivalToggle, arrival = '', newheadToggle, newhead = '' } = data;

  return (
    <Window title="Automated Announcement System" width={500} height={225}>
      <Window.Content>
        <Section
          title="Arrival Announcement"
          buttons={
            <Button
              icon={arrivalToggle ? 'power-off' : 'times'}
              selected={arrivalToggle}
              onClick={() => act('ArrivalToggle')}
            >
              {arrivalToggle ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Message"
              buttons={
                <Button
                  icon="info"
                  tooltip={TOOLTIP_TEXT}
                  tooltipPosition="left"
                />
              }
            >
              <Input
                fluid
                value={arrival}
                onChange={(value) =>
                  act('ArrivalText', {
                    newText: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Departmental Head Announcement"
          buttons={
            <Button
              icon={newheadToggle ? 'power-off' : 'times'}
              selected={newheadToggle}
              onClick={() => act('NewheadToggle')}
            >
              {newheadToggle ? 'On' : 'Off'}
            </Button>
          }
        >
          <LabeledList>
            <LabeledList.Item
              label="Message"
              buttons={
                <Button
                  icon="info"
                  tooltip={TOOLTIP_TEXT}
                  tooltipPosition="left"
                />
              }
            >
              <Input
                fluid
                value={newhead}
                onChange={(value) =>
                  act('NewheadText', {
                    newText: value,
                  })
                }
              />
            </LabeledList.Item>
          </LabeledList>
        </Section>
      </Window.Content>
    </Window>
  );
};
