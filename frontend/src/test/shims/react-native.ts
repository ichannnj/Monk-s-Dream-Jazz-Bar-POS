export default {};
export const Platform = {
  OS: 'web',
  select: (obj: Record<string, any>) => obj?.web ?? obj?.default,
};
export const StyleSheet = {
  create: (s: any) => s,
  absoluteFill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
};
export const View = 'View';
export const Text = 'Text';
export const Pressable = 'Pressable';
export const TextInput = 'TextInput';
export const Modal = 'Modal';
export const ScrollView = 'ScrollView';
export const FlatList = 'FlatList';
export const Switch = 'Switch';
export const ActivityIndicator = 'ActivityIndicator';
export const TouchableOpacity = 'TouchableOpacity';
export const KeyboardAvoidingView = 'KeyboardAvoidingView';
export const Image = 'Image';
export const Linking = { openURL: async () => true };
export const AppState = { addEventListener: () => ({ remove: () => {} }) };
export const Dimensions = { get: () => ({ width: 1024, height: 768 }) };
export const useWindowDimensions = () => ({ width: 1024, height: 768 });
export const Animated = {
  Value: class {
    constructor(_v: number) {}
  },
  View: 'Animated.View',
  sequence: () => ({ start: () => {} }),
  timing: () => ({ start: () => {} }),
  spring: () => ({ start: () => {} }),
};
