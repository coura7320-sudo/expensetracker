import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';

import { useAuth } from '@/context/AuthContext';
import { registerForPushNotificationsAsync } from '@/services/notificationService';

export function usePushNotifications() {
  const { user } = useAuth();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [lastNotification, setLastNotification] =
    useState<Notifications.Notification | null>(null);
  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }

    registerForPushNotificationsAsync(user.id)
      .then((token) => setExpoPushToken(token))
      .catch((err) => console.warn('Push registration failed:', err));

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        setLastNotification(notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(() => {});

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [user]);

  return {
    expoPushToken: user ? expoPushToken : null,
    lastNotification: user ? lastNotification : null,
  };
}
