import React, { useState } from 'react';
import { SupabaseAccountState } from '../hooks/useSupabaseAccount';
import { PeerConnectionStatus } from '../network/peerMultiplayer';
import { BotPersonality, GameSetupConfig, MapId, TokenIconId } from '../types/game';
import { RoomSnapshot } from '../types/multiplayer';
import { AuthModal } from './AuthModal';
import { Background3DCanvas } from './board3d/Background3DCanvas';
import { GuestProfileData, LandingView } from './LandingView';
import { LobbyView } from './LobbyView';
import { MapSelectView } from './MapSelectView';
import { ProfileModal } from './ProfileModal';
import { SetupView } from './SetupView';
import { WaitingRoomView } from './WaitingRoomView';

interface StartFlowProps {
  account: SupabaseAccountState;
  guestProfile?: GuestProfileData | null;
  onUpdateGuestProfile?: (next: GuestProfileData) => void;
  onSignedOut: () => void;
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
  account,
  guestProfile,
  onUpdateGuestProfile,
  onSignedOut,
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
  const [accountModalMode, setAccountModalMode] = useState<
    'none' | 'profile' | 'auth'
  >('none');

  const savedProfilePreset = account.profile
    ? {
        name: account.profile.display_name,
        color: account.profile.avatar_color,
        icon: account.profile.avatar_icon,
      }
    : guestProfile ?? null;

  const activeMapPreview: MapId = activeRoom ? activeRoom.mapId : mapId;
  const bgMode: 'landing' | 'map' | 'card' =
    !activeRoom && step === 'home'
      ? 'landing'
      : !activeRoom && step === 'map'
        ? 'map'
        : 'card';

  return (
    <div
      className={`relative min-h-[100dvh] h-[100dvh] w-screen overflow-x-hidden text-[#2B1D16] flex items-center justify-center ${
        bgMode === 'landing' ? 'overflow-hidden' : 'overflow-y-auto py-4'
      }`}
    >
      {/* Shared Slowly-Rotating 3D Miniature Board Background (sharp on Landing, MapSelect, Setup & Online) */}
      <Background3DCanvas mapId={activeMapPreview} mode={bgMode} />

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
          initialProfile={savedProfilePreset}
          onBack={() => {
            onExitLobby();
            setStep('home');
          }}
          onCreateRoom={onCreateRoom}
          onJoinRoom={onJoinRoom}
        />
      ) : step === 'home' ? (
        <LandingView
          profile={account.profile}
          guestProfile={account.user ? null : guestProfile}
          onOpenAccount={() =>
            setAccountModalMode(
              account.user || guestProfile ? 'profile' : 'auth',
            )
          }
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
          initialProfile={savedProfilePreset}
          onBack={() => setStep('map')}
          onStartGame={onStartGame}
        />
      )}

      {accountModalMode === 'profile' && (account.user || guestProfile) && (
        <ProfileModal
          account={account}
          guestProfile={account.user ? null : guestProfile}
          onSaveGuest={onUpdateGuestProfile}
          onSwitchToAuth={() => setAccountModalMode('auth')}
          onClose={() => setAccountModalMode('none')}
          onSignedOut={onSignedOut}
        />
      )}

      {accountModalMode === 'auth' && (
        <AuthModal
          account={account}
          onClose={() => setAccountModalMode('none')}
        />
      )}
    </div>
  );
};
