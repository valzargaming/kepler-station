import {
  addHighlightSetting,
  loadSettings,
  removeHighlightSetting,
  updateHighlightSetting,
} from './actions';
import { settingsReducer } from './reducer';

jest.mock(
  'tgui-core/uuid',
  () => {
    let next = 0;
    return { createUuid: () => `hl-${next++}` };
  },
  { virtual: true },
);

describe('settingsReducer highlight settings', () => {
  const getInitialState = () =>
    settingsReducer(undefined, { type: '@@INIT', payload: undefined });

  it('resets default highlight in highlightSettingById without mutating highlightSettings array', () => {
    let state = getInitialState();
    state = settingsReducer(
      state,
      updateHighlightSetting({
        id: 'default',
        highlightText: 'kepler, romulus',
        highlightColor: '#00ff00',
      }),
    );
    expect(state.highlightText).toBe('kepler, romulus');
    expect(state.highlightColor).toBe('#00ff00');

    state = settingsReducer(state, removeHighlightSetting({ id: 'default' }));
    expect(state.highlightSettings).toEqual(['default']);
    expect((state.highlightSettings as any).default).toBeUndefined();
    expect(state.highlightSettingById.default.highlightText).toBe('');
    expect(state.highlightSettingById.default.highlightColor).toBe('#ffdd44');
    expect(state.highlightText).toBe('');
    expect(state.highlightColor).toBe('#ffdd44');
  });

  it('allows clearing default highlightText to empty string and persists across loadSettings', () => {
    let state = getInitialState();
    state = settingsReducer(
      state,
      updateHighlightSetting({
        id: 'default',
        highlightText: 'alert',
      }),
    );
    expect(state.highlightText).toBe('alert');
    expect(state.highlightSettingById.default.highlightText).toBe('alert');

    state = settingsReducer(
      state,
      updateHighlightSetting({
        id: 'default',
        highlightText: '',
      }),
    );
    expect(state.highlightText).toBe('');
    expect(state.highlightSettingById.default.highlightText).toBe('');

    const reloaded = settingsReducer(
      getInitialState(),
      loadSettings({ ...state }),
    );
    expect(reloaded.highlightText).toBe('');
    expect(reloaded.highlightSettingById.default.highlightText).toBe('');
  });

  it('removes non-default highlight settings cleanly', () => {
    let state = getInitialState();
    state = settingsReducer(state, addHighlightSetting());
    expect(state.highlightSettings.length).toBe(2);
    const addedId = state.highlightSettings[1];
    expect(state.highlightSettingById[addedId]).toBeDefined();

    state = settingsReducer(state, removeHighlightSetting({ id: addedId }));
    expect(state.highlightSettings).toEqual(['default']);
    expect(state.highlightSettingById[addedId]).toBeUndefined();
  });
});
