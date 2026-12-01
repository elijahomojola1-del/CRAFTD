import { Linking, Platform } from 'react-native';
import { Alert } from './alert';

// The public website. On the web build we use the address the page is served from.
const SITE_URL = 'https://craftd-1.expo.app';

export function siteUrl(path: string): string {
  const origin = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : SITE_URL;
  return origin + path;
}

// Opens WhatsApp (app or web) with the message ready to send to any chat or group.
export async function shareOnWhatsApp(message: string): Promise<void> {
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open WhatsApp', 'Please check that WhatsApp is installed and try again.');
  }
}
