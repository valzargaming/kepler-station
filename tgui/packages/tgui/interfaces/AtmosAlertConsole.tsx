import { Button, Section } from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type AtmosAlertConsoleData = {
  priority?: string[];
  minor?: string[];
};

export const AtmosAlertConsole = () => {
  const { act, data } = useBackend<AtmosAlertConsoleData>();
  const priorityAlerts = data.priority || [];
  const minorAlerts = data.minor || [];

  return (
    <Window width={350} height={300}>
      <Window.Content scrollable>
        <Section title="Alarms">
          <ul>
            {priorityAlerts.length === 0 && (
              <li className="color-good">No Priority Alerts</li>
            )}
            {priorityAlerts.map((alert) => (
              <li key={alert}>
                <Button
                  icon="times"
                  color="bad"
                  onClick={() => act('clear', { zone: alert })}
                >
                  {alert}
                </Button>
              </li>
            ))}
            {minorAlerts.length === 0 && (
              <li className="color-good">No Minor Alerts</li>
            )}
            {minorAlerts.map((alert) => (
              <li key={alert}>
                <Button
                  icon="times"
                  color="average"
                  onClick={() => act('clear', { zone: alert })}
                >
                  {alert}
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      </Window.Content>
    </Window>
  );
};
