import React, { useState } from 'react';
import { PeerConnectionStatus } from '../network/peerMultiplayer';
import { BotPersonality, GameSetupConfig, MapId, TokenIconId } from '../types/game';
import { RoomSnapshot } from '../types/multiplayer';
import { Background3DCanvas } from './board3d/Background3DCanvas';
import { LandingView } from './LandingView';
import { LobbyView } from './LobbyView';
import { MapSelectView } from './MapSelectView';
import { SetupView } from './SetupView';
import { WaitingRoomView } from './WaitingRoomView';

interface StartFlowProps {
  onStartGame: (config: GameSetupConfig) => void;
  onlineConnectionStatus: PeerConnectionStatus;
  activeRoom: RoomSnapshot | null;
  onlinePlayerId: string | null;
  onlineError: string | null;
  onExitLobby: () => void;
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
  activeRoom,
  onlinePlayerId,
  onlineError,
  onExitLobby,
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
    <div className="relative min-h-[100dvh] h-[100dvh] w-screen overflow-y-auto overflow-x-hidden text-[#2B1D16] flex items-center justify-center py-4">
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
          errorMessage={onlineError}
          onBack={() => {
            onExitLobby();
            setStep('home');
          }}
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
        />
      ) : step === 'home' ? (
        <LandingView
          onPlayWithBot={() => setStep('map')}
          onPlayOnline={() => setStep('lobby')}
        />
      ) : step === 'map' ? (
        <MapSelectView
          initialMapId={mapId}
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
