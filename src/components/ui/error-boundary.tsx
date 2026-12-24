import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameButton } from '@/components/ui/game-button';
import { GameText } from '@/components/ui/game-text';
import { palette, spacing } from '@/theme';

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, _info: ErrorInfo): void {
    if (__DEV__) {
      console.warn('[orbitle] recovered from render error', error.name);
    }
  }

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.root}>
        <GameText variant="title" align="center">
          Something went wrong
        </GameText>
        <GameText variant="body" color={palette.textMuted} align="center">
          Your saved stars and coins are still on this device. Restart the orbit to continue.
        </GameText>
        <GameButton label="Try again" onPress={() => this.setState({ hasError: false })} />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: palette.midnight,
  },
});
