import { useTheme } from 'next-themes';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import dtpWhiteLogo from '@/assets/DTP_whitetext.svg';
import dtpStandardLogo from '@/assets/DTP_standard.svg';

interface AuthHeaderProps {
  halfWidth?: boolean;
}

export function AuthHeader({ halfWidth = false }: AuthHeaderProps) {
  const { resolvedTheme } = useTheme();
  const logo = resolvedTheme === 'dark' ? dtpWhiteLogo : dtpStandardLogo;

  return (
    <header 
      className={`fixed top-0 left-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${
        halfWidth ? 'w-full lg:w-1/2 lg:border-r' : 'right-0'
      }`}
    >
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        <img 
          src={logo} 
          alt="DataTools Pro" 
          className="h-12 w-auto"
        />
        <ThemeToggle />
      </div>
    </header>
  );
}