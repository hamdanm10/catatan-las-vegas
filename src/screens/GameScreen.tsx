import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
  Animated,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '../theme';
import { getGame, saveGame, getTotalScore } from '../storage/gameStorage';
import { Game, Player, Round } from '../types';
import { GameNavProp, GameRouteProp } from '../navigation/types';
import ScoreInputModal from '../components/ScoreInputModal';

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

interface Props {
  navigation: GameNavProp;
  route: GameRouteProp;
}

function scoreColor(score: number): string {
  if (score > 0) return colors.positive;
  if (score < 0) return colors.negative;
  return colors.textSecondary;
}

function formatScore(score: number): string {
  if (score > 0) return `+${score}`;
  return score.toString();
}

function PlayerCard({
  player,
  total,
  roundScore,
  isLeader,
  onPress,
}: {
  player: Player;
  total: number;
  roundScore: number | undefined;
  isLeader: boolean;
  onPress: () => void;
}) {
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  const sColor = scoreColor(total);

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={1} style={styles.playerCardWrapper}>
      <Animated.View
        style={[
          styles.playerCard,
          isLeader && styles.playerCardLeader,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Top accent bar */}
        <View style={[styles.cardAccentBar, { backgroundColor: sColor }]} />


        {/* Avatar */}
        <View style={[styles.playerAvatar, isLeader && styles.playerAvatarLeader]}>
          <Text style={styles.playerAvatarText}>{player.name.charAt(0).toUpperCase()}</Text>
        </View>

        {/* Name */}
        <Text style={styles.playerCardName} numberOfLines={1}>{player.name}</Text>

        {/* Total score — main focus */}
        <Text style={[styles.playerScore, { color: sColor }]}>{formatScore(total)}</Text>

        {/* Round badge or tap hint */}
        {roundScore !== undefined ? (
          <View style={[styles.roundBadge, { borderColor: scoreColor(roundScore) + '55' }]}>
            <Text style={[styles.roundBadgeText, { color: scoreColor(roundScore) }]}>
              {formatScore(roundScore)}
            </Text>
            <Text style={styles.roundBadgeLabel}> this round</Text>
          </View>
        ) : (
          <View style={styles.tapHintRow}>
            <Text style={styles.tapHint}>tap to score</Text>
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

function RoundHistoryRow({ round, players }: { round: Round; players: Player[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      style={styles.historyRow}
      onPress={() => setExpanded(e => !e)}
      activeOpacity={0.75}
    >
      <View style={styles.historyHeader}>
        <Text style={styles.historyRound}>Round {round.roundNumber}</Text>
        <Text style={styles.historyToggle}>{expanded ? '▲' : '▼'}</Text>
      </View>
      {expanded && (
        <View style={styles.historyDetails}>
          {players.map(p => {
            const s = round.scores[p.id];
            if (s === undefined) return null;
            return (
              <View key={p.id} style={styles.historyDetailRow}>
                <Text style={styles.historyPlayerName}>{p.name}</Text>
                <Text style={[styles.historyScore, { color: scoreColor(s) }]}>
                  {formatScore(s)}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function GameScreen({ navigation, route }: Props) {
  const { gameId } = route.params;
  const insets = useSafeAreaInsets();
  const [game, setGame] = useState<Game | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getGame(gameId).then(setGame);
    }, [gameId]),
  );

  if (!game) return null;

  const currentRoundObj = game.rounds.find(r => r.roundNumber === game.currentRound);

  const handlePlayerPress = (player: Player) => {
    setSelectedPlayer(player);
    setModalVisible(true);
  };

  const handleScoreConfirm = async (score: number) => {
    if (!selectedPlayer || !game) return;
    setModalVisible(false);

    const updatedGame = { ...game };
    let round = updatedGame.rounds.find(r => r.roundNumber === updatedGame.currentRound);

    if (!round) {
      round = {
        id: uid(),
        roundNumber: updatedGame.currentRound,
        scores: {},
        createdAt: new Date().toISOString(),
      };
      updatedGame.rounds = [...updatedGame.rounds, round];
    } else {
      updatedGame.rounds = updatedGame.rounds.map(r =>
        r.roundNumber === updatedGame.currentRound ? { ...r, scores: { ...r.scores } } : r,
      );
      round = updatedGame.rounds.find(r => r.roundNumber === updatedGame.currentRound)!;
    }

    round.scores[selectedPlayer.id] = score;
    await saveGame(updatedGame);
    setGame({ ...updatedGame });
    setSelectedPlayer(null);
  };

  const handleNextRound = () => {
    const allScored = game.players.every(p => currentRoundObj?.scores[p.id] !== undefined);
    if (!allScored) {
      Alert.alert(
        'Not all players scored',
        'Some players have not entered a score for this round. Continue anyway?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: confirmNextRound },
        ],
      );
    } else {
      confirmNextRound();
    }
  };

  const confirmNextRound = async () => {
    const updated = { ...game, currentRound: game.currentRound + 1 };
    await saveGame(updated);
    setGame(updated);
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const sortedPlayers = [...game.players].sort(
    (a, b) => getTotalScore(game, b.id) - getTotalScore(game, a.id),
  );
  const leaderId = sortedPlayers[0]?.id;

  const selectedTotal = selectedPlayer ? getTotalScore(game, selectedPlayer.id) : 0;
  const existingScore = selectedPlayer ? currentRoundObj?.scores[selectedPlayer.id] : undefined;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} hitSlop={12}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.gameName} numberOfLines={1}>{game.name}</Text>
          <View style={styles.roundPill}>
            <Text style={styles.roundPillText}>ROUND {game.currentRound}</Text>
          </View>
        </View>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Player Grid — rows of 2 */}
        <Text style={styles.sectionLabel}>SCOREBOARD</Text>
        <View style={styles.playerGrid}>
          {chunkArray(game.players, 2).map((row, rowIdx) => (
            <View key={rowIdx} style={styles.playerRow}>
              {row.map(player => (
                <PlayerCard
                  key={player.id}
                  player={player}
                  total={getTotalScore(game, player.id)}
                  roundScore={currentRoundObj?.scores[player.id]}
                  isLeader={player.id === leaderId && game.rounds.length > 0}
                  onPress={() => handlePlayerPress(player)}
                />
              ))}
              {/* Filler so a lone card doesn't stretch full-width */}
              {row.length === 1 && <View style={styles.playerCardWrapper} />}
            </View>
          ))}
        </View>

        {/* Round History */}
        {game.rounds.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { marginTop: spacing.xl }]}>ROUND HISTORY</Text>
            <View style={styles.historyList}>
              {[...game.rounds].reverse().map(r => (
                <RoundHistoryRow key={r.id} round={r} players={game.players} />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Next Round Button */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <TouchableOpacity style={styles.nextRoundBtn} onPress={handleNextRound} activeOpacity={0.8}>
          <Text style={styles.nextRoundText}>NEXT ROUND  →</Text>
        </TouchableOpacity>
      </View>

      {/* Score Input Modal */}
      {selectedPlayer && (
        <ScoreInputModal
          visible={modalVisible}
          playerName={selectedPlayer.name}
          currentTotal={selectedTotal}
          existingScore={existingScore}
          onConfirm={handleScoreConfirm}
          onCancel={() => {
            setModalVisible(false);
            setSelectedPlayer(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  },
  backIcon: {
    fontSize: 22,
    color: colors.accent,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  gameName: {
    ...font.heading,
    color: colors.text,
  },
  roundPill: {
    backgroundColor: colors.accent + '22',
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.accent + '55',
  },
  roundPillText: {
    ...font.caption,
    color: colors.accent,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  sectionLabel: {
    ...font.caption,
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.md,
  },
  playerGrid: {
    gap: spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  playerCardWrapper: {
    flex: 1,
  },
  playerCard: {
    flex: 1,
    aspectRatio: 0.78,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  playerCardLeader: {
    borderColor: colors.accent + '88',
    backgroundColor: colors.cardActive,
  },
  cardAccentBar: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    marginBottom: spacing.sm,
    opacity: 0.7,
  },
  leaderCrown: {
    position: 'absolute',
    top: spacing.sm + 2,
    right: spacing.sm,
    fontSize: 14,
  },
  playerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent + '18',
    borderWidth: 1.5,
    borderColor: colors.accent + '44',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerAvatarLeader: {
    backgroundColor: colors.accent + '30',
    borderColor: colors.accent + '99',
  },
  playerAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.accent,
  },
  playerCardName: {
    ...font.label,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  playerScore: {
    fontSize: 38,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -1,
  },
  roundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
  },
  roundBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  roundBadgeLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  tapHintRow: {
    paddingVertical: 4,
  },
  tapHint: {
    ...font.caption,
    color: colors.textMuted,
  },
  historyList: {
    gap: spacing.sm,
  },
  historyRow: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  historyRound: {
    ...font.label,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  historyToggle: {
    ...font.caption,
    color: colors.textMuted,
  },
  historyDetails: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  historyDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  historyPlayerName: {
    ...font.body,
    color: colors.textSecondary,
  },
  historyScore: {
    ...font.label,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  nextRoundBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  nextRoundText: {
    ...font.label,
    fontWeight: '800',
    color: '#1a1200',
    letterSpacing: 2,
    fontSize: 15,
  },
});
