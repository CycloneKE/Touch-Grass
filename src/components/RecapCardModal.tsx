import { useRef } from 'react';
import { Download, X } from 'lucide-react';
import { AvatarMark, renderAvatarOnCanvas } from './AvatarMark';
import { PodiumIllustration } from './art/PodiumIllustration';
import type { PlayMode, PlayerPublic } from '../shared/types';

interface RecapCardModalProps {
  open: boolean;
  onClose: () => void;
  roomCode: string;
  mode: PlayMode;
  players: PlayerPublic[];
}

export function computeAwards(players: PlayerPublic[]) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const champion = sorted[0];

  const riddleMaster = [...players].sort(
    (a, b) => b.stats.riddlesSolved - a.stats.riddlesSolved || b.score - a.score
  )[0];

  const shengBoss = [...players].sort(
    (a, b) => b.stats.bluffsFooled - a.stats.bluffsFooled || b.stats.correctCount - a.stats.correctCount
  )[0];

  const fastest = [...players]
    .filter((p) => p.stats.fastestAnswerMs !== null)
    .sort((a, b) => (a.stats.fastestAnswerMs ?? 99999) - (b.stats.fastestAnswerMs ?? 99999))[0];

  return { champion, riddleMaster, shengBoss, fastest, sorted };
}

export function RecapCardModal({ open, onClose, roomCode, mode, players }: RecapCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!open) return null;
  const { champion, riddleMaster, shengBoss, fastest, sorted } = computeAwards(players);

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#13110F';
    ctx.fillRect(0, 0, 1080, 1920);

    // Subtle geometric confetti shapes across top banner
    const confetti = [
      { x: 140, y: 120, r: 10, c: '#E09F3E' },
      { x: 860, y: 110, r: 12, c: '#2D936C' },
      { x: 960, y: 210, r: 9, c: '#F26419' },
      { x: 760, y: 260, r: 8, c: '#1B9AAA' },
      { x: 940, y: 340, r: 11, c: '#E09F3E' },
    ];
    confetti.forEach((dot) => {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      ctx.fillStyle = dot.c;
      ctx.fill();
    });

    // Kitenge border accent bars top & bottom
    ctx.fillStyle = '#E09F3E';
    ctx.fillRect(64, 72, 952, 10);
    ctx.fillStyle = '#2D936C';
    ctx.fillRect(64, 84, 476, 6);
    ctx.fillStyle = '#F26419';
    ctx.fillRect(540, 84, 476, 6);
    ctx.fillStyle = '#E09F3E';
    ctx.fillRect(64, 1824, 952, 10);

    // Header
    ctx.fillStyle = '#E09F3E';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TOUCH GRASS · EAST AFRICAN GAME NIGHT', 64, 152);

    ctx.fillStyle = '#F6F2EA';
    ctx.font = '800 78px "Bricolage Grotesque", sans-serif';
    ctx.fillText(mode === 'couples' ? 'Couples Sync Recap' : 'Squad Night Recap', 64, 248);

    ctx.fillStyle = '#A89F91';
    ctx.font = '500 30px "JetBrains Mono", monospace';
    ctx.fillText(`ROOM ${roomCode} · ${players.length} PLAYERS`, 64, 304);

    // Illustrated 1st / 2nd / 3rd Podium + Winner Avatar
    ctx.fillStyle = '#1B1815';
    ctx.fillRect(64, 344, 952, 340);
    ctx.strokeStyle = 'rgba(224,159,62,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 344, 952, 340);

    const p1 = sorted[0];
    const p2 = sorted[1];
    const p3 = sorted[2];

    // 2nd place pedestal
    if (p2) {
      renderAvatarOnCanvas(ctx, p2.avatarId, 240, 444, 42);
      ctx.fillStyle = '#F6F2EA';
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p2.name.slice(0, 12), 240, 514);
    }
    ctx.fillStyle = '#1B9AAA';
    ctx.fillRect(140, 540, 200, 118);
    ctx.fillStyle = '#F6F2EA';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2', 240, 614);

    // 1st place pedestal + champion avatar
    if (p1) {
      renderAvatarOnCanvas(ctx, p1.avatarId, 540, 412, 54);
      ctx.fillStyle = '#E09F3E';
      ctx.font = '800 34px "Bricolage Grotesque", sans-serif';
      ctx.fillText(p1.name.slice(0, 14), 540, 492);
      ctx.fillStyle = '#2D936C';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(`${p1.score} PTS`, 540, 524);
    }
    ctx.fillStyle = '#E09F3E';
    ctx.fillRect(420, 540, 240, 144);
    ctx.fillStyle = '#13110F';
    ctx.font = '800 54px "JetBrains Mono", monospace';
    ctx.fillText('1', 540, 622);

    // 3rd place pedestal
    if (p3) {
      renderAvatarOnCanvas(ctx, p3.avatarId, 840, 466, 38);
      ctx.fillStyle = '#F6F2EA';
      ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(p3.name.slice(0, 12), 840, 524);
    }
    ctx.fillStyle = '#F26419';
    ctx.fillRect(740, 566, 200, 92);
    ctx.fillStyle = '#13110F';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.fillText('3', 840, 628);

    ctx.textAlign = 'left';

    // Awards
    const awards = [
      { title: 'RIDDLE MASTER', name: riddleMaster?.name ?? '—', detail: `${riddleMaster?.stats.riddlesSolved ?? 0} vitendawili solved` },
      { title: 'SHENG BOSS', name: shengBoss?.name ?? '—', detail: `${shengBoss?.stats.bluffsFooled ?? 0} friends fooled` },
      {
        title: 'FASTEST FINGER',
        name: fastest?.name ?? '—',
        detail: fastest?.stats.fastestAnswerMs ? `${(fastest.stats.fastestAnswerMs / 1000).toFixed(1)}s reaction` : 'Steady pace',
      },
    ];

    awards.forEach((aw, i) => {
      const y = 720 + i * 162;
      ctx.fillStyle = '#201D1A';
      ctx.fillRect(64, y, 952, 138);
      ctx.fillStyle = '#A89F91';
      ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(aw.title, 104, y + 48);
      ctx.fillStyle = '#F6F2EA';
      ctx.font = '700 42px "Bricolage Grotesque", sans-serif';
      ctx.fillText(aw.name, 104, y + 102);
      ctx.fillStyle = '#E09F3E';
      ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(aw.detail, 560, y + 98);
    });

    // Top Leaderboard
    ctx.fillStyle = '#A89F91';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FINAL STANDINGS', 64, 1265);

    sorted.slice(0, 5).forEach((p, idx) => {
      const y = 1315 + idx * 88;
      ctx.fillStyle = '#F6F2EA';
      ctx.font = '600 36px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${idx + 1}. ${p.name}`, 64, y);
      ctx.fillStyle = '#E09F3E';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(`${p.score} pts`, 800, y);
    });

    ctx.fillStyle = '#A89F91';
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Play live on TV & phone browsers — Touch Grass', 64, 1775);

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `touch-grass-recap-${roomCode}.png`;
    link.href = url;
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Recap Card"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#201d1a] border border-[#f6f2ea]/15 rounded-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f6f2ea]/10">
          <h3 className="text-lg font-bold text-[#f6f2ea]">Shareable Status Recap</h3>
          <button
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#a89f91] hover:text-[#f6f2ea] hover:bg-[#2a2622] transition-colors"
            aria-label="Close recap"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <PodiumIllustration players={players} />

          <div className="bg-[#13110f] border border-[#e09f3e]/30 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#a89f91]">
              <span>Touch Grass</span>
              <span className="font-mono-tabular">Room {roomCode}</span>
            </div>
            {champion && (
              <div className="flex items-center gap-3.5">
                <AvatarMark avatarId={champion.avatarId} size={48} />
                <div>
                  <p className="text-xs text-[#e09f3e] font-semibold">Crowned Champion</p>
                  <p className="text-2xl font-bold font-display text-[#f6f2ea]">
                    {champion.name}
                  </p>
                  <p className="text-sm font-mono-tabular text-[#2d936c] font-semibold">
                    {champion.score} pts
                  </p>
                </div>
              </div>
            )}
            <div className="kanga-divider" />
            <div className="grid grid-cols-1 gap-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#a89f91]">Riddle Master</span>
                <span className="font-semibold text-[#f6f2ea]">{riddleMaster?.name ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#a89f91]">Sheng Boss</span>
                <span className="font-semibold text-[#f6f2ea]">{shengBoss?.name ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#a89f91]">Fastest Finger</span>
                <span className="font-semibold text-[#f6f2ea]">{fastest?.name ?? '—'}</span>
              </div>
            </div>
          </div>

          <canvas ref={canvasRef} className="hidden" />
          <button
            onClick={handleDownloadPng}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#e09f3e] text-[#13110f] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#ebb156] transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download 9:16 PNG for WhatsApp Status
          </button>
        </div>
      </div>
    </div>
  );
}
