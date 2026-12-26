import {
  Box,
  Button,
  LabeledList,
  NoticeBox,
  ProgressBar,
  Section,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type SkillEntry = {
  playername?: string;
  path: string;
  name: string;
  desc: string;
  lvlnum: number;
  lvl: string;
  exp: number;
  exp_prog: number;
  exp_req: number;
  exp_percent: number;
  max_exp: number;
};

type SkillPanelData = {
  skills?: SkillEntry[];
};

const skillgreen = {
  color: 'lightgreen',
  fontWeight: 'bold',
};

const skillyellow = {
  color: '#FFDB58',
  fontWeight: 'bold',
};

export const SkillPanel = () => {
  const { act, data } = useBackend<SkillPanelData>();
  const skills = data.skills || [];
  const playerName = skills[0]?.playername || 'Skills';

  return (
    <Window title="Manage Skills" width={600} height={500}>
      <Window.Content scrollable>
        <Section title={playerName}>
          {skills.length === 0 ? (
            <NoticeBox>No skill data available.</NoticeBox>
          ) : (
            <LabeledList>
              {skills.map((skill) => (
                <LabeledList.Item
                  key={skill.path || skill.name}
                  label={skill.name}
                >
                  <span style={skillyellow}>{skill.desc}</span>
                  <br />
                  <Level skillLvlNum={skill.lvlnum} skillLvl={skill.lvl} />
                  <br />
                  Total Experience: [{skill.exp} XP]
                  <br />
                  XP To Next Level:{' '}
                  {skill.exp_req !== 0 ? (
                    <span>
                      [{skill.exp_prog} / {skill.exp_req}]
                    </span>
                  ) : (
                    <span style={skillgreen}>[MAXXED]</span>
                  )}
                  <br />
                  Overall Skill Progress: [{skill.exp} / {skill.max_exp}]
                  <ProgressBar value={skill.exp_percent ?? 0} color="good" />
                  <br />
                  <Button
                    onClick={() =>
                      act('adj_exp', {
                        skill: skill.path,
                      })
                    }
                  >
                    Adjust Exp
                  </Button>
                  <Button
                    onClick={() =>
                      act('set_exp', {
                        skill: skill.path,
                      })
                    }
                  >
                    Set Exp
                  </Button>
                  <Button
                    onClick={() =>
                      act('set_lvl', {
                        skill: skill.path,
                      })
                    }
                  >
                    Set Level
                  </Button>
                  <br />
                  <br />
                </LabeledList.Item>
              ))}
            </LabeledList>
          )}
        </Section>
      </Window.Content>
    </Window>
  );
};

type LevelProps = {
  skillLvlNum: number;
  skillLvl: string;
};

const Level = ({ skillLvlNum, skillLvl }: LevelProps) => {
  return (
    <Box inline>
      Level: [
      <Box inline bold textColor={`hsl(${skillLvlNum * 50}, 50%, 50%)`}>
        {skillLvl}
      </Box>
      ]
    </Box>
  );
};
