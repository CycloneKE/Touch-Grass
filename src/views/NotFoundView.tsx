import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../components/BrandMark';

interface NotFoundViewProps {
  title?: string;
  message?: string;
  onExitHome: () => void;
}

export function NotFoundView({
  title = 'Page not found',
  message = 'That address does not match any page on Touch Grass. Check the link for typing mistakes, or go back to the home page.',
  onExitHome,
}: NotFoundViewProps) {
  return (
    <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex flex-col justify-center gap-6 p-6 max-w-md mx-auto text-center">
      <div className="space-y-3">
        <div className="flex justify-center">
          <BrandLogo size="sm" />
        </div>
        <h1 className="text-3xl font-extrabold font-display">{title}</h1>
        <p className="text-sm text-[#a89f91] leading-relaxed">{message}</p>
      </div>
      <button
        onClick={onExitHome}
        className="w-full min-h-[52px] rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-base flex items-center justify-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to home
      </button>
    </div>
  );
}
