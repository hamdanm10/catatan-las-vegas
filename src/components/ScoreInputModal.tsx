import React, { useState, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Animated,
  Platform,
} from 'react-native';
import { colors, font, radius, spacing } from '../theme';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { parseScoreFromText } from '../utils/parseScore';

interface Props {
  visible: boolean;
  playerName: string;
  currentTotal: number;
  existingScore?: number;
  onConfirm: (score: number) => void;
  onCancel: () => void;
}

export default function ScoreInputModal({
  visible,
  playerName,
  currentTotal,
  existingScore,
  onConfirm,
  onCancel,
}: Props) {
  const [input, setInput] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  const handleVoiceResult = useCallback((text: string) => {
    const parsed = parseScoreFromText(text);
    if (parsed !== null) {
      setInput(parsed.toString());
      setVoiceError('');
    } else {
      setVoiceError(`Could not parse: "${text}"`);
    }
  }, []);

  const { isListening, isAvailable, startListening, stopListening } =
    useVoiceInput(handleVoiceResult);

  useEffect(() => {
    if (visible) {
      setInput(existingScore !== undefined ? existingScore.toString() : '');
      setVoiceError('');
    }
  }, [visible, existingScore]);

  useEffect(() => {
    if (!isListening) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [isListening, pulseAnim]);

  const parsedValue = parseFloat(input.replace(',', '.'));
  const isValid = input.trim() !== '' && !isNaN(parsedValue);
  const newTotal = isValid ? currentTotal + parsedValue : currentTotal;
  const scoreColor =
    !isValid ? colors.textMuted
    : parsedValue > 0 ? colors.positive
    : parsedValue < 0 ? colors.negative
    : colors.textSecondary;

  const handleConfirm = () => {
    if (!isValid) return;
    Keyboard.dismiss();
    onConfirm(parsedValue);
  };

  const handleMic = async () => {
    if (isListening) {
      stopListening();
    } else {
      setVoiceError('');
      const result = await startListening();
      if (!result.ok) {
        setVoiceError(result.error ?? 'Could not start voice recognition.');
      }
    }
  };

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onCancel}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onCancel} />
      <View style={styles.sheet}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.playerInitial}>{playerName.charAt(0).toUpperCase()}</Text>
          <View>
            <Text style={styles.playerName}>{playerName}</Text>
            <Text style={styles.totalLabel}>
              Total: <Text style={styles.totalValue}>{currentTotal >= 0 ? `+${currentTotal}` : currentTotal}</Text>
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionLabel}>Score this round</Text>

        {/* Input Row */}
        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, { color: scoreColor }]}
            value={input}
            onChangeText={text => {
              setInput(text);
              setVoiceError('');
            }}
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
          />

          {isAvailable && (
            <TouchableOpacity style={styles.micBtn} onPress={handleMic} activeOpacity={0.75}>
              <Animated.View style={{ transform: [{ scale: isListening ? pulseAnim : 1 }] }}>
                <Text style={[styles.micIcon, isListening && styles.micIconActive]}>
                  {isListening ? '⏹' : '🎤'}
                </Text>
              </Animated.View>
              {isListening && <Text style={styles.listeningText}>Listening…</Text>}
            </TouchableOpacity>
          )}
        </View>

        {!!voiceError && <Text style={styles.voiceError}>{voiceError}</Text>}

        {/* Preview */}
        {isValid && (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>New total: </Text>
            <Text style={[styles.previewValue, { color: newTotal >= 0 ? colors.positive : colors.negative }]}>
              {newTotal >= 0 ? `+${newTotal}` : newTotal}
            </Text>
          </View>
        )}

        {/* Buttons */}
        <View style={styles.buttons}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} activeOpacity={0.75}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.confirmBtn, !isValid && styles.confirmBtnDisabled]}
            onPress={handleConfirm}
            activeOpacity={0.8}
            disabled={!isValid}
          >
            <Text style={styles.confirmText}>Confirm</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderColor: colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  playerInitial: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent + '22',
    textAlign: 'center',
    textAlignVertical: 'center',
    color: colors.accent,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 48,
    borderWidth: 1.5,
    borderColor: colors.accent + '55',
  },
  playerName: {
    ...font.heading,
    color: colors.text,
  },
  totalLabel: {
    ...font.label,
    color: colors.textSecondary,
    marginTop: 2,
  },
  totalValue: {
    fontWeight: '700',
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  sectionLabel: {
    ...font.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 42,
    fontWeight: '700',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    textAlign: 'center',
  },
  micBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    minWidth: 64,
    height: 72,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: 4,
  },
  micIcon: {
    fontSize: 28,
  },
  micIconActive: {
    // active state handled by pulse animation
  },
  listeningText: {
    ...font.caption,
    color: colors.accent,
  },
  voiceError: {
    ...font.caption,
    color: colors.negative,
    marginTop: spacing.xs,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  previewLabel: {
    ...font.body,
    color: colors.textMuted,
  },
  previewValue: {
    ...font.heading,
    fontWeight: '700',
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  cancelText: {
    ...font.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  confirmBtn: {
    flex: 2,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
  },
  confirmBtnDisabled: {
    backgroundColor: colors.accentDim,
    opacity: 0.5,
  },
  confirmText: {
    ...font.body,
    fontWeight: '700',
    color: '#1a1200',
  },
});
