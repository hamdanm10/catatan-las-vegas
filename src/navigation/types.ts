import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

export type RootStackParamList = {
  Home: undefined;
  CreateGame: undefined;
  Game: { gameId: string };
};

export type HomeNavProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;
export type CreateGameNavProp = NativeStackNavigationProp<RootStackParamList, 'CreateGame'>;
export type GameNavProp = NativeStackNavigationProp<RootStackParamList, 'Game'>;
export type GameRouteProp = RouteProp<RootStackParamList, 'Game'>;
