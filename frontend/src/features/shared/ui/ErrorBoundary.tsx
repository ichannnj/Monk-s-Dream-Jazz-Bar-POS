import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI Exception caught by ErrorBoundary:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View className="flex-1 items-center justify-center bg-ledger-canvas p-6">
          <View className="w-full max-w-lg rounded-2xl border border-status-error/40 bg-ledger-surface p-6">
            <View className="mb-4 flex-row items-center gap-3">
              <View className="h-12 w-12 items-center justify-center rounded-xl bg-status-error-subtle border border-status-error/25">
                <Text className="text-pos-lg font-extrabold text-status-error">!</Text>
              </View>
              <View className="flex-1">
                <Text className="text-pos-lg font-extrabold text-ledger-ink">
                  Something went wrong
                </Text>
                <Text className="text-base font-medium text-ledger-muted">
                  Monk&apos;s Dream POS encountered an unexpected view error.
                </Text>
              </View>
            </View>

            <ScrollView className="max-h-48 rounded-xl bg-ledger-card p-3.5 mb-5 border border-ledger-border">
              <Text className="text-base font-mono text-status-error select-text">
                {this.state.error?.message || 'Unknown runtime error'}
              </Text>
              {this.state.errorInfo?.componentStack && (
                <Text className="mt-2 text-base font-mono text-ledger-muted select-text">
                  {this.state.errorInfo.componentStack}
                </Text>
              )}
            </ScrollView>

            <View className="flex-row gap-3">
              <Pressable
                onPress={this.handleReset}
                className="flex-1 min-h-[48px] items-center justify-center rounded-xl bg-velvet px-4 active:bg-velvet-strong"
                accessibilityRole="button"
                accessibilityLabel="Reload Application"
              >
                <Text className="text-base font-bold text-ledger-surface">Reload Application</Text>
              </Pressable>
              <Pressable
                onPress={() => this.setState({ hasError: false, error: null, errorInfo: null })}
                className="min-h-[48px] items-center justify-center rounded-xl border border-ledger-border bg-ledger-card px-5 active:bg-ledger-canvas"
                accessibilityRole="button"
                accessibilityLabel="Dismiss"
              >
                <Text className="text-base font-semibold text-ledger-ink">Dismiss</Text>
              </Pressable>
            </View>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}
