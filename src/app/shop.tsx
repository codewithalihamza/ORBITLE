import { Pressable, View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Frame, sections } from '@/components/shop/frame';
import { DailyWheel } from '@/components/game/reward-deck';
import { GameText } from '@/components/ui/game-text';
import { palette } from '@/theme';
export default function Shop() {
  const router = useRouter();
  return (
    <Frame>
      {Object.values(sections).map((s) => (
        <Pressable
          key={s.name}
          accessibilityRole="button"
          accessibilityLabel={s.name}
          onPress={() => router.push(s.route)}
          style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
        >
          <LinearGradient
            colors={[s.color + '55', '#241953', '#141432']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderColor: s.color + '99',
              borderWidth: 1,
              borderRadius: 24,
              padding: 16,
              flexDirection: 'row',
              gap: 14,
              alignItems: 'center',
            }}
          >
            <LinearGradient
              colors={[s.color, '#34176c']}
              style={{
                width: 58,
                height: 58,
                borderRadius: 22,
                borderTopWidth: 2,
                borderColor: '#ffffffaa',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 32 }}>{s.icon}</Text>
            </LinearGradient>
            <View style={{ flex: 1, gap: 3 }}>
              <GameText variant="subtitle">{s.name}</GameText>
              <GameText variant="caption" color={palette.textMuted}>
                {s.hint}
              </GameText>
            </View>
            <GameText variant="title" color={s.color}>
              ›
            </GameText>
          </LinearGradient>
        </Pressable>
      ))}
      <DailyWheel />
    </Frame>
  );
}
