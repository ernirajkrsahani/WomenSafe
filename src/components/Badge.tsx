import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  variant?: 'terracotta' | 'neutral' | 'success' | 'warning' | 'danger' | 'default';
}

const VARIANT_STYLES: Record<NonNullable<BadgeProps['variant']>, string> = {
  terracotta: 'bg-[#fcedeb] text-[#cb4b39] border border-[#f3e8e6]',
  neutral: 'bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]',
  default: 'bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]',
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border border-amber-200',
  danger: 'bg-[#fcedeb] text-[#cb4b39] border border-[#cb4b39]/30',
};

export const Badge: React.FC<BadgeProps> = ({ 
  children, 
  icon, 
  className = '', 
  variant = 'terracotta' 
}) => {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.terracotta;

  return (
    <span
      className={`font-mono text-[11px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 rounded-full inline-flex items-center gap-1.5 select-none leading-none ${styles} ${className}`}
    >
      {icon && <span className="w-3 h-3 flex items-center justify-center">{icon}</span>}
      {children}
    </span>
  );
};
