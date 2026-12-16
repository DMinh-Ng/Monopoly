import React, { useState } from 'react';
import { ConnectionStatus } from '../network/multiplayerClient';
import { BotPersonality, GameSetupConfig, MapId, TokenIconId } from '../types/game';
import { RoomSnapshot, RoomSummary } from '../types/multiplayer';
import { Background3DCanvas } from './board3d/Background3DCanvas';
import { LandingView } from './LandingView';
import { LobbyView } from './LobbyView';
import { MapSelectView } from './MapSelectView';
import { SetupView } from './SetupView';
import { WaitingRoomView } from './WaitingRoomView';

interface StartFlowProps {
  onStartGame: (config: GameSetupConfig) => void;
  onlineConnectionStatus: ConnectionStatus;
  onlineRooms: RoomSummary[];
  activeRoom: RoomSnapshot | null;
  onlinePlayerId: string | null;
  onlineError: string | null;
  onEnterLobby: () => void;
  onExitLobby: () => void;
  onRefreshRooms: () => void;
  onCreateRoom: (params: {
    playerName: string;
    color: string;
    icon: TokenIconId;
    mapId: MapId;
    botPersonality: BotPersonality;
  }) => void;
  onJoinRoom: (params: {
    roomCode: string;
    playerName: string;
    color: string;
    icon: TokenIconId;
  }) => void;
  onLeaveRoom: () => void;
  onToggleReady: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onUpdateRoomConfig: (patch: {
    mapId?: MapId;
    botPersonality?: BotPersonality;
  }) => void;
  onStartOnlineMatch: () => void;
}

type Step = 'home' | 'map' | 'setup' | 'lobby';

export const StartFlow: React.FC<StartFlowProps> = ({
  onStartGame,
  onlineConnectionStatus,
  onlineRooms,
  activeRoom,
  onlinePlayerId,
  onlineError,
  onEnterLobby,
  onExitLobby,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onToggleReady,
  onAddBot,
  onRemoveBot,
  onUpdateRoomConfig,
  onStartOnlineMatch,
}) => {
  const [step, setStep] = useState<Step>('home');
  const [mapId, setMapId] = useState<MapId>('vn');

  const activeMapPreview: MapId = activeRoom ? activeRoom.mapId : mapId;

  return (
    <div className="relative h-screen w-screen overflow-hidden text-[#2B1D16] flex items-center justify-center">
      {/* Shared Slowly-Rotating 3D Miniature Board Background across all Start/Lobby/Waiting screens */}
      <Background3DCanvas mapId={activeMapPreview} />

      {activeRoom && onlinePlayerId ? (
        <WaitingRoomView
          room={activeRoom}
          myPlayerId={onlinePlayerId}
          errorMessage={onlineError}
          onLeave={() => {
            onLeaveRoom();
            setStep('lobby');
          }}
          onToggleReady={onToggleReady}
          onAddBot={onAddBot}
          onRemoveBot={onRemoveBot}
          onUpdateConfig={onUpdateRoomConfig}
          onStartMatch={onStartOnlineMatch}
        />
      ) : step === 'lobby' ? (
        <LobbyView
          connectionStatus={onlineConnectionStatus}
          rooms={onlineRooms}
          errorMessage={onlineError}
          onBack={() => {
            onExitLobby();
            setStep('home');
          }}
          onRefreshRooms={onRefreshRooms}
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
        />
      ) : step === 'home' ? (
        <LandingView
          onPlayWithBot={() => setStep('map')}
          onPlayOnline={() => {
            onEnterLobby();
            setStep('lobby');
          }}
        />
      ) : step === 'map' ? (
        <MapSelectView
          onHoverMap={(id) => setMapId(id)}
          onSelectMap={(id) => {
            setMapId(id);
            setStep('setup');
          }}
          onBack={() => setStep('home')}
        />
      ) : (
        <SetupView
          mapId={mapId}
          onBack={() => setStep('map')}
          onStartGame={onStartGame}
        />
      )}
    </div>
  );
};
