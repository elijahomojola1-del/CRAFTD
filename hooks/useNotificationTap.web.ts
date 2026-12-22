// Web build of useNotificationTap. Metro picks this file over the .ts one when
// the platform is web, so the native module is never touched here.
//
// This exists because guarding inside the hook is not enough:
// Notifications.useLastNotificationResponse() throws on web
// ("ExpoNotifications.getLastNotificationResponse is not available on web"),
// and a hook has to be called before any check inside it can run. The throw
// came from _layout, so it took the whole app down and every page rendered
// blank. There are no push notifications to tap on the web, so there is
// nothing for this to do.
export function useNotificationTap(): void {}
