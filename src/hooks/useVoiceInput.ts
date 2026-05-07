import { useState, useEffect, useCallback, useRef } from 'react';
import { NativeModules, DeviceEventEmitter, Platform, PermissionsAndroid } from 'react-native';

function getVoiceModule(): any {
  // NativeModules may be a proxy in bridgeless mode — check explicitly
  try {
    return NativeModules?.VoiceModule ?? null;
  } catch {
    return null;
  }
}

export function useVoiceInput(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  // On Android we always show the mic button — availability is confirmed at call time
  const [isAvailable, setIsAvailable] = useState(Platform.OS === 'android');
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    const mod = getVoiceModule();
    if (mod?.isAvailable) {
      mod.isAvailable()
        .then((available: boolean) => {
          // Only hide button if we definitively know it's unavailable
          if (!available) setIsAvailable(false);
        })
        .catch(() => {
          // Keep isAvailable = true and let startListening handle any error
        });
    }

    const resultSub = DeviceEventEmitter.addListener('onSpeechResults', (e: any) => {
      const results: string[] = e?.value ?? [];
      if (results.length > 0) {
        onResultRef.current(results[0]);
      }
      setIsListening(false);
    });

    const endSub = DeviceEventEmitter.addListener('onSpeechEnd', () => {
      setIsListening(false);
    });

    const errorSub = DeviceEventEmitter.addListener('onSpeechError', () => {
      setIsListening(false);
    });

    return () => {
      resultSub.remove();
      endSub.remove();
      errorSub.remove();
    };
  }, []);

  const requestMicPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    try {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone Permission',
          message: 'Card Scorer needs microphone access for voice score input.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }, []);

  const startListening = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const mod = getVoiceModule();
    if (!mod) {
      return { ok: false, error: 'Voice module not available on this build.' };
    }

    const hasPermission = await requestMicPermission();
    if (!hasPermission) {
      return { ok: false, error: 'Microphone permission denied.' };
    }

    try {
      setIsListening(true);
      mod.startRecognizing('id-ID');
      return { ok: true };
    } catch (e: any) {
      setIsListening(false);
      return { ok: false, error: e?.message ?? 'Failed to start voice recognition.' };
    }
  }, [requestMicPermission]);

  const stopListening = useCallback(() => {
    setIsListening(false);
  }, []);

  return { isListening, isAvailable, startListening, stopListening };
}
