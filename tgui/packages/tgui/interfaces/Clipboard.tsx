import {
  Box,
  Button,
  Divider,
  LabeledList,
  Section,
  Stack,
} from 'tgui-core/components';

import { useBackend } from '../backend';
import { Window } from '../layouts';

type ClipboardData = {
  pen?: string;
  top_paper?: string;
  top_paper_ref?: string;
  paper?: string[];
  paper_ref?: string[];
};

export const Clipboard = () => {
  const { act, data } = useBackend<ClipboardData>();
  const { pen, top_paper, top_paper_ref } = data;
  const paper = Array.isArray(data.paper) ? data.paper : [];
  const paperRef = Array.isArray(data.paper_ref) ? data.paper_ref : [];

  return (
    <Window title="Clipboard" width={400} height={500}>
      <Window.Content backgroundColor="#704D25" scrollable>
        <Section>
          {pen ? (
            <LabeledList>
              <LabeledList.Item
                label="Pen"
                buttons={
                  <Button icon="eject" onClick={() => act('remove_pen')} />
                }
              >
                {pen}
              </LabeledList.Item>
            </LabeledList>
          ) : (
            <Box color="white" textAlign="center">
              No pen attached!
            </Box>
          )}
        </Section>
        <Divider />
        {top_paper ? (
          <Stack
            align="center"
            color="black"
            backgroundColor="white"
            style={{ padding: '2px 2px 0 2px' }}
          >
            <Stack.Item grow>
              <Box textAlign="center">{top_paper}</Box>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon={pen ? 'pen' : 'eye'}
                onClick={() => act('edit_paper', { ref: top_paper_ref })}
              />
              <Button
                icon="tag"
                onClick={() => act('rename_paper', { ref: top_paper_ref })}
              />
              <Button
                icon="eject"
                onClick={() => act('remove_paper', { ref: top_paper_ref })}
              />
            </Stack.Item>
          </Stack>
        ) : (
          <Section>
            <Box color="white" textAlign="center">
              The clipboard is empty!
            </Box>
          </Section>
        )}
        {paper.length > 0 && <Divider />}
        {paper.map((paperItem, index) => {
          const ref = paperRef[index];
          return (
            <Stack
              key={ref ?? `${paperItem}-${index}`}
              align="center"
              color="black"
              backgroundColor="white"
              style={{ padding: '2px 2px 0 2px' }}
              mb={0.5}
            >
              <Stack.Item>
                <Button
                  icon="chevron-up"
                  color="transparent"
                  iconColor="black"
                  onClick={() => act('move_top_paper', { ref })}
                />
              </Stack.Item>
              <Stack.Item grow>
                <Box textAlign="center">{paperItem}</Box>
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon={pen ? 'pen' : 'eye'}
                  onClick={() => act('edit_paper', { ref })}
                />
                <Button
                  icon="tag"
                  onClick={() => act('rename_paper', { ref })}
                />
                <Button
                  icon="eject"
                  onClick={() => act('remove_paper', { ref })}
                />
              </Stack.Item>
            </Stack>
          );
        })}
      </Window.Content>
    </Window>
  );
};
