import { useBackend } from '../backend';
import { Window } from '../layouts';
import { GenericUplink } from './Uplink';

type MalfunctionModulePickerData = {
  processingTime?: number;
};

export const MalfunctionModulePicker = () => {
  const { data } = useBackend<MalfunctionModulePickerData>();
  const { processingTime = 0 } = data;

  return (
    <Window width={620} height={525} theme="malfunction">
      <Window.Content scrollable>
        <GenericUplink currencyAmount={processingTime} currencySymbol="PT" />
      </Window.Content>
    </Window>
  );
};
