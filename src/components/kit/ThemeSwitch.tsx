import { setTheme, useTheme } from '../../lib/theme';
import { Moon, Sun } from '../icons';

/** The sun offers the light look, the moon brings the dark one back. */
export function ThemeSwitch({ className = '' }: { className?: string }) {
  const light = useTheme() === 'light';
  const label = light ? 'Switch to dark mode' : 'Switch to light mode';
  return (
    <button
      type="button"
      onClick={() => setTheme(light ? 'dark' : 'light')}
      aria-label={label}
      title={label}
      className={`size-11 shrink-0 rounded-full bg-raised text-fg flex items-center justify-center cursor-pointer hover:brightness-110 ${className}`}
    >
      {light ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
    </button>
  );
}
