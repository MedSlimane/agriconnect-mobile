import { Text, View } from 'react-native';

/**
 * The middle tab uses `tabPress` in `_layout` to open AI Analysis; this screen is a fallback.
 */
export default function UploadTabPlaceholder() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#64748b' }}>Open AI analysis from the + button</Text>
    </View>
  );
}
