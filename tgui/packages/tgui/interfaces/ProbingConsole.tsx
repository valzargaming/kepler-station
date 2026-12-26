import { Button, LabeledList, NoticeBox, Section } from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { Window } from '../layouts';

// code/__DEFINES/stat.dm
const STAT_CONSCIOUS = 0;
const STAT_SOFTER_CRIT = 1;
const STAT_SOFT_CRIT = 2;
const STAT_UNCONSCIOUS = 3;
const STAT_HARD_CRIT = 4;
const STAT_DEAD = 5;

type ProbingConsoleData = {
  open: BooleanLike;
  feedback: string;
  occupant: BooleanLike;
  occupant_name?: string | null;
  occupant_status?: number | null;
};

const getOccupantStatusDisplay = (status?: number | null) => {
  switch (status) {
    case STAT_DEAD:
      return { label: 'Deceased', color: 'bad' };
    case STAT_HARD_CRIT:
      return { label: 'Critical', color: 'bad' };
    case STAT_UNCONSCIOUS:
      return { label: 'Unconscious', color: 'average' };
    case STAT_SOFTER_CRIT:
    case STAT_SOFT_CRIT:
      return { label: 'Critical', color: 'average' };
    case STAT_CONSCIOUS:
    default:
      return { label: 'Conscious', color: 'good' };
  }
};

export const ProbingConsole = () => {
  const { act, data } = useBackend<ProbingConsoleData>();
  const { open, feedback, occupant, occupant_name, occupant_status } = data;
  const statusDisplay = getOccupantStatusDisplay(occupant_status);
  const isDead = occupant_status === STAT_DEAD;

  return (
    <Window width={330} height={207} theme="abductor">
      <Window.Content>
        <Section>
          <LabeledList>
            <LabeledList.Item label="Machine Report">
              {feedback}
            </LabeledList.Item>
          </LabeledList>
        </Section>
        <Section
          title="Scanner"
          buttons={
            <Button
              icon={open ? 'sign-out-alt' : 'sign-in-alt'}
              onClick={() => act('door')}
            >
              {open ? 'Close' : 'Open'}
            </Button>
          }
        >
          {occupant ? (
            <LabeledList>
              <LabeledList.Item label="Name">{occupant_name}</LabeledList.Item>
              <LabeledList.Item label="Status" color={statusDisplay.color}>
                {statusDisplay.label}
              </LabeledList.Item>
              <LabeledList.Item label="Experiments">
                <Button
                  icon="thermometer"
                  disabled={isDead}
                  onClick={() =>
                    act('experiment', {
                      experiment_type: 1,
                    })
                  }
                >
                  Probe
                </Button>
                <Button
                  icon="brain"
                  disabled={isDead}
                  onClick={() =>
                    act('experiment', {
                      experiment_type: 2,
                    })
                  }
                >
                  Dissect
                </Button>
                <Button
                  icon="search"
                  disabled={isDead}
                  onClick={() =>
                    act('experiment', {
                      experiment_type: 3,
                    })
                  }
                >
                  Analyze
                </Button>
              </LabeledList.Item>
            </LabeledList>
          ) : (
            <NoticeBox>No Subject</NoticeBox>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};
