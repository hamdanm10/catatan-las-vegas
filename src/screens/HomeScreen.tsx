import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, spacing } from '../theme';
import { getGames, deleteGame, getTotalScore } from '../storage/gameStorage';
import { Game } from '../types';
import { HomeNavProp } from '../navigation/types';

interface Props {
  navigation: HomeNavProp;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function GameListItem({ game, onDelete, onPress }: { game: Game; onDelete: () => void; onPress: () => void }) {
  const leader = game.players.length
    ? game.players.reduce((best, p) =>
        getTotalScore(game, p.id) > getTotalScore(game, best.id) ? p : best,
      )
    : null;
  const leaderScore = leader ? getTotalScore(game, leader.id) : 0;

  const handleDelete = () => {
    Alert.alert(
      'Delete Game',
      `Are you sure you want to delete "${game.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ],
    );
  };

  return (
    <TouchableOpacity style={styles.gameCard} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.gameCardLeft}>
        <Text style={styles.gameName} numberOfLines={1}>{game.name}</Text>
        <Text style={styles.gameMeta}>
          {game.players.length} player{game.players.length !== 1 ? 's' : ''} · {game.rounds.length} round{game.rounds.length !== 1 ? 's' : ''}
        </Text>
        {leader && (
          <Text style={styles.gameLeader}>
            {leader.name} ({leaderScore >= 0 ? `+${leaderScore}` : leaderScore})
          </Text>
        )}
        <Text style={styles.gameDate}>{formatDate(game.createdAt)}</Text>
      </View>
      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} hitSlop={12}>
        <Text style={styles.deleteIcon}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

export default function HomeScreen({ navigation }: Props) {
  const [games, setGames] = useState<Game[]>([]);
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      getGames().then(setGames);
    }, []),
  );

  const handleDelete = async (id: string) => {
    await deleteGame(id);
    setGames(prev => prev.filter(g => g.id !== id));
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.suitRow}>♠ ♥ ♦ ♣</Text>
        <Text style={styles.appTitle}>CATATAN LAS VEGAS</Text>
        <Text style={styles.appSubtitle}>Track your card game scores</Text>
      </View>

      {/* New Game Button */}
      <TouchableOpacity
        style={styles.newGameBtn}
        onPress={() => navigation.navigate('CreateGame')}
        activeOpacity={0.8}
      >
        <Text style={styles.newGameIcon}>＋</Text>
        <Text style={styles.newGameText}>NEW GAME</Text>
      </TouchableOpacity>

      {/* Games List */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>RECENT GAMES</Text>
        <Text style={styles.listCount}>{games.length}</Text>
      </View>

      <FlatList
        data={games}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <GameListItem
            game={item}
            onDelete={() => handleDelete(item.id)}
            onPress={() => navigation.navigate('Game', { gameId: item.id })}
          />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.lg }]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🃏</Text>
            <Text style={styles.emptyTitle}>No games yet</Text>
            <Text style={styles.emptySubtitle}>Tap NEW GAME to start tracking scores</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  suitRow: {
    fontSize: 18,
    color: colors.accent,
    letterSpacing: 6,
    marginBottom: spacing.sm,
  },
  appTitle: {
    ...font.title,
    color: colors.text,
    letterSpacing: 2,
  },
  appSubtitle: {
    ...font.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  newGameBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    gap: spacing.sm,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  newGameIcon: {
    fontSize: 20,
    color: '#1a1200',
    fontWeight: '700',
  },
  newGameText: {
    ...font.label,
    color: '#1a1200',
    fontWeight: '800',
    letterSpacing: 2,
    fontSize: 15,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  listTitle: {
    ...font.caption,
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  listCount: {
    ...font.caption,
    color: colors.accent,
    backgroundColor: colors.accent + '22',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    overflow: 'hidden',
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  gameCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  gameCardLeft: {
    flex: 1,
    gap: 3,
  },
  gameName: {
    ...font.heading,
    color: colors.text,
  },
  gameMeta: {
    ...font.label,
    color: colors.textSecondary,
  },
  gameLeader: {
    ...font.label,
    color: colors.accent,
    marginTop: 2,
  },
  gameDate: {
    ...font.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  deleteBtn: {
    padding: spacing.sm,
    marginLeft: spacing.sm,
  },
  deleteIcon: {
    fontSize: 16,
    color: colors.textMuted,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: spacing.xxl,
    gap: spacing.sm,
  },
  emptyIcon: {
    fontSize: 52,
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    ...font.heading,
    color: colors.textSecondary,
  },
  emptySubtitle: {
    ...font.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
