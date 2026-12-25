import { Pressable, StyleSheet, View } from 'react-native';

import { syncGameplayMusic } from '@/services';
import { usePuzzleStore, useSettingsStore } from '@/store';
import { palette, radii } from '@/theme';
import { usePressGuard } from '@/hooks/use-press-guard';

type MusicToggleProps = {
  compact?: boolean;
};

export function MusicToggle({ compact = false }: MusicToggleProps) {
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const setMusicEnabled = useSettingsStore((state) => state.setMusicEnabled);
  const muted = !musicEnabled;
  const guardedOnPress = usePressGuard(() => {
    setMusicEnabled(!musicEnabled);
    void syncGameplayMusic(usePuzzleStore.getState().isPaused);
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={muted ? 'Unmute background music' : 'Mute background music'}
      accessibilityState={{ selected: !muted }}
      onPress={guardedOnPress}
      style={[styles.base, compact && styles.compact]}
    >
      <View style={[styles.note, muted && styles.noteMuted]} />
      {muted ? <View style={styles.slash} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    width: 40,
    height: 40,
  },
  note: {
    width: 10,
    height: 14,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: palette.cyan,
  },
  noteMuted: {
    backgroundColor: palette.textMuted,
  },
  slash: {
    position: 'absolute',
    width: 22,
    height: 2,
    borderRadius: 2,
    backgroundColor: palette.coral,
    transform: [{ rotate: '-45deg' }],
  },
});
