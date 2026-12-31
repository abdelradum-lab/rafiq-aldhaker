import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { StatusBar } from '@capacitor/status-bar';

window.Capacitor = Capacitor;
window.RafiqPlugins = { Geolocation, Haptics, LocalNotifications, StatusBar };
