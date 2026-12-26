import { NtosWindow } from '../layouts';
import { CargoContent } from './Cargo';

export const NtosCargo = () => {
  return (
    <NtosWindow width={800} height={500}>
      <NtosWindow.Content scrollable>
        <CargoContent />
      </NtosWindow.Content>
    </NtosWindow>
  );
};
