import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { App as CapApp } from '@capacitor/app';

export const isNative = () => Capacitor.isNativePlatform();

/**
 * Initializes mobile platform services such as status bar, splash screen, and back button
 * @param {Function} onBack - callback when hardware back button is pressed
 */
export const initMobileApp = (onBack = null) => {
  if (!isNative()) return;

  try {
    // Configure status bar
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#0f766e' }).catch(() => {});

    // Hide splash screen after initialization
    setTimeout(() => {
      SplashScreen.hide().catch(() => {});
    }, 500);

    // Setup hardware back button
    if (onBack) {
      CapApp.addListener('backButton', ({ canGoBack }) => {
        onBack(canGoBack);
      });
    }
  } catch (err) {
    console.warn('Mobile app initialization notice:', err);
  }
};

/**
 * Retrieves GPS coordinates using native Capacitor Geolocation on Android,
 * or standard browser navigator.geolocation on Web.
 */
export const getDevicePosition = async (options = { enableHighAccuracy: true, timeout: 15000 }) => {
  if (isNative()) {
    try {
      const permission = await Geolocation.checkPermissions();
      if (permission.location !== 'granted') {
        const req = await Geolocation.requestPermissions();
        if (req.location !== 'granted') {
          throw new Error('Location permission denied by user.');
        }
      }
      const pos = await Geolocation.getCurrentPosition(options);
      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy || 10,
      };
    } catch (err) {
      console.warn('Native geolocation fallback to browser:', err);
    }
  }

  // Fallback to web browser geolocation
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this platform.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy || 15,
        });
      },
      (err) => reject(err),
      options
    );
  });
};

/**
 * Captures or selects an image using native camera/gallery prompt on Android,
 * returns a standard File object compatible with existing uploadApi.uploadImage()
 */
export const captureDevicePhoto = async () => {
  if (isNative()) {
    try {
      const photo = await Camera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt, // Prompts user: Camera or Photos
      });

      if (photo.webPath) {
        const response = await fetch(photo.webPath);
        const blob = await response.blob();
        const filename = `civic_photo_${Date.now()}.${photo.format || 'jpg'}`;
        return new File([blob], filename, { type: blob.type || 'image/jpeg' });
      }
    } catch (err) {
      if (err.message && err.message.includes('User cancelled')) {
        return null;
      }
      console.warn('Native camera capture fallback:', err);
    }
  }

  return null;
};
