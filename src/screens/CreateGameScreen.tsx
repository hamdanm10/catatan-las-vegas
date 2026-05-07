import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '../theme';
import { saveGame } from '../storage/gameStorage';
import { Game, Player } from '../types';
import { CreateGameNavProp } from '../navigation/types';
function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

interface Props {
  navigation: CreateGameNavProp;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

export default function CreateGameScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [gameName, setGameName] = useState('');
  const [playerCount, setPlayerCount] = useState(2);
  const [playerNames, setPlayerNames] = useState<string[]>(['', '']);

  const updateCount = (delta: number) => {
    const next = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, playerCount + delta));
    if (next === playerCount) return;
    setPlayerCount(next);
    setPlayerNames(prev => {
      if (next > prev.length) {
        return [...prev, ...Array(next - prev.length).fill('')];
      }
      return prev.slice(0, next);
    });
  };

  const updatePlayerName = (idx: number, name: string) => {
    setPlayerNames(prev => {
      const copy = [...prev];
      copy[idx] = name;
      return copy;
    });
  };

  const handleCreate = async () => {
    const name = gameName.trim() || `Game ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

    const players: Player[] = playerNames.map((n, i) => ({
      id: uid(),
      name: n.trim() || `Player ${i + 1}`,
    }));

    const game: Game = {
      id: uid(),
      name,
      players,
      rounds: [],
      currentRound: 1,
      createdAt: new Date().toISOString(),
    };

    await saveGame(game);
    navigation.replace('Game', { gameId: game.id });
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={12}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Game</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Game Name */}
          <Text style={styles.label}>GAME NAME</Text>
          <TextInput
            style={styles.textInput}
            value={gameName}
            onChangeText={setGameName}
            placeholder="e.g. Poker Night"
            placeholderTextColor={colors.textMuted}
            returnKeyType="next"
            maxLength={40}
          />

          {/* Player Count */}
          <Text style={[styles.label, { marginTop: spacing.xl }]}>NUMBER OF PLAYERS</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity
              style={[styles.counterBtn, playerCount === MIN_PLAYERS && styles.counterBtnDisabled]}
              onPress={() => updateCount(-1)}
              disabled={playerCount === MIN_PLAYERS}
            >
              <Text style={styles.counterBtnText}>−</Text>
            </TouchableOpacity>
            <View style={styles.counterDisplay}>
              <Text style={styles.counterValue}>{playerCount}</Text>
              <Text style={styles.counterSub}>players</Text>
            </View>
            <TouchableOpacity
              style={[styles.counterBtn, playerCount === MAX_PLAYERS && styles.counterBtnDisabled]}
              onPress={() => updateCount(1)}
              disabled={playerCount === MAX_PLAYERS}
            >
              <Text style={styles.counterBtnText}>＋</Text>
            </TouchableOpacity>
          </View>

          {/* Player Names */}
          <Text style={[styles.label, { marginTop: spacing.xl }]}>PLAYER NAMES</Text>
          <View style={styles.playerList}>
            {playerNames.map((name, i) => (
              <View key={i} style={styles.playerRow}>
                <View style={styles.playerIndex}>
                  <Text style={styles.playerIndexText}>{i + 1}</Text>
                </View>
                <TextInput
                  style={styles.playerInput}
                  value={name}
                  onChangeText={text => updatePlayerName(i, text)}
                  placeholder={`Player ${i + 1}`}
                  placeholderTextColor={colors.textMuted}
                  returnKeyType={i < playerNames.length - 1 ? 'next' : 'done'}
                  maxLength={20}
                />
              </View>
            ))}
          </View>

          {/* Create Button */}
          <TouchableOpacity style={styles.createBtn} onPress={handleCreate} activeOpacity={0.8}>
            <Text style={styles.createBtnText}>CREATE GAME</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  backBtn: {
    width: 40,
    alignItems: 'flex-start',
  },
  backIcon: {
    fontSize: 22,
    color: colors.accent,
  },
  headerTitle: {
    ...font.heading,
    color: colors.text,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  label: {
    ...font.caption,
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  textInput: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    ...font.body,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  counterBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnDisabled: {
    opacity: 0.3,
  },
  counterBtnText: {
    fontSize: 24,
    color: colors.accent,
    fontWeight: '700',
    lineHeight: 28,
  },
  counterDisplay: {
    flex: 1,
    alignItems: 'center',
  },
  counterValue: {
    ...font.scoreXL,
    color: colors.accent,
    lineHeight: 50,
  },
  counterSub: {
    ...font.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  playerList: {
    gap: spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  playerIndex: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerIndexText: {
    ...font.label,
    color: colors.accent,
    fontWeight: '700',
  },
  playerInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.text,
    ...font.body,
  },
  createBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  createBtnText: {
    ...font.label,
    fontWeight: '800',
    color: '#1a1200',
    letterSpacing: 2,
    fontSize: 15,
  },
});
