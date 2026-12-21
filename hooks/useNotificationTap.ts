import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { getToken } from '../utils/tokenStorage';

// What the server attaches to each push (myapp/views.py):
//   {type: 'new_booking',      booking_id}       -> work someone wants done
//   {type: 'booking_<status>', booking_id}       -> an update on work you asked for
//   {type: 'new_message',      conversation_id}
type PushData = {
  type?: string;
  booking_id?: number | string;
  conversation_id?: number | string;
};

function routeFor(data: PushData): string | null {
  const type = typeof data.type === 'string' ? data.type : '';

  if (type === 'new_message' && data.conversation_id != null) {
    return `/conversation/${data.conversation_id}`;
  }
  // The provider is told about work coming in.
  if (type === 'new_booking') {
    return '/received-bookings';
  }
  // The client is told their own booking moved on: booking_accepted and so on.
  if (type.startsWith('booking_')) {
    return '/my-bookings';
  }
  return null;
}

// Opens the screen a tapped notification is about. useLastNotificationResponse
// covers both cases: a tap while the app is running, and a tap that started it
// from closed, which a listener alone would miss because it is registered too
// late to see it.
export function useNotificationTap(): void {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  // The same response stays on every render, so each one is acted on once.
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web' || !response) return;

    const id = response.notification.request.identifier;
    if (handled.current === id) return;

    const route = routeFor(
      (response.notification.request.content.data ?? {}) as PushData
    );
    if (!route) return;

    handled.current = id;

    // A signed-out user would only be bounced straight to /login by the guard
    // in _layout, so the tap is dropped instead.
    let cancelled = false;
    getToken().then((token) => {
      if (token && !cancelled) router.push(route as never);
    });
    return () => {
      cancelled = true;
    };
  }, [response, router]);
}
