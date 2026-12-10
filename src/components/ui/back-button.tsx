// مكون زر موحد للعودة إلى لوحة التحكم
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

interface BackButtonProps {
    onClick: () => void;
    className?: string;
}

export const BackToDashboardButton = ({ onClick, className = '' }: BackButtonProps) => {
    const { t, language } = useLanguage();
    const BackArrow = language === 'Ar' ? ArrowRight : ArrowLeft;

    return (
        <Button
            onClick={onClick}
            variant="outline"
            className={`mb-6 flex items-center gap-2
        hover:bg-primary hover:text-primary-foreground 
        transition-all duration-300 
        hover:scale-105 hover:shadow-lg
        border-2 border-border hover:border-primary
        ${className}`}
        >
            <BackArrow className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            {t('backToDashboard')}
        </Button>
    );
};
