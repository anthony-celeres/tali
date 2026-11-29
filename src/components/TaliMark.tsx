import { Image } from 'react-native';

export function TaliMark({ size = 32 }: { size?: number }) {
  return (
    <Image
      accessibilityIgnoresInvertColors
      accessible={false}
      source={require('../../assets/images/tali-avatar-green.png')}
      style={{ width: size, height: size }}
    />
  );
}
