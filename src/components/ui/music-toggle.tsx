import { Pressable, StyleSheet, View } from 'react-native';

import { useSettingsStore } from '@/store';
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
      <View style={styles.stem} />
      <View style={styles.flag} />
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
    width: 44,
    height: 44,
  },
  note: {
    position: 'absolute',
    width: 12,
    height: 9,
    left: 11,
    bottom: 11,
    borderRadius: 6,
    transform: [{ rotate: '-20deg' }],
    backgroundColor: palette.cyan,
  },
  stem: {
    position: 'absolute',
    width: 3,
    height: 19,
    left: 20,
    top: 9,
    borderRadius: 2,
    backgroundColor: palette.cyan,
  },
  flag: {
    position: 'absolute',
    width: 10,
    height: 4,
    left: 20,
    top: 9,
    borderRadius: 2,
    backgroundColor: palette.cyan,
    transform: [{ rotate: '20deg' }],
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
