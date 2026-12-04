export const useSharedValue = (v: any) => ({ value: v });
export const useAnimatedStyle = (fn: () => any) => (typeof fn === 'function' ? fn() : {});
export const withSpring = (v: any) => v;
export const withTiming = (v: any) => v;
export const withSequence = (...args: any[]) => args[args.length - 1];
export const interpolateColor = (_val: any, _input: any, output: any[]) => output?.[0] ?? '#000';
export const Easing = { linear: (v: any) => v, ease: (v: any) => v };
export default {
  View: 'Animated.View',
  Text: 'Animated.Text',
  createAnimatedComponent: (c: any) => c,
};
