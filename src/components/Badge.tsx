import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  variant?: 'terracotta' | 'neutral';
}

export const Badge: React.FC<BadgeProps> = ({ 
  children, 
  icon, 
  className = '', 
  variant = 'terracotta' 
}) => {
  const styles = variant === 'terracotta'
    ? 'bg-[#fcedeb] text-[#cb4b39] border border-[#f3e8e6]'
    : 'bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]';

  return (
    <span
      className={`font-mono text-[11px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 select-none leading-none ${styles} ${className}`}
    >
      {icon && <span className="w-3 h-3 flex items-center justify-center">{icon}</span>}
      {children}
    </span>
  );
};
