import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X, Laptop } from 'lucide-react';
import { formatFcfa, getDiscountPercent, getEffectivePrice } from '../../lib/format';
import { ToastItem } from '../../hooks/useStore';

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F1F5F9] text-[#64748B] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Laptop className="h-8 w-8 stroke-[1.5] mb-2 opacity-60" />
        {fallbackTitle && (
          <span className="text-xs text-center px-3 line-clamp-1">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function MotionReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PriceDisplay({
  priceFcfa,
  promoPriceFcfa,
  size = 'md',
}: {
  priceFcfa: number;
  promoPriceFcfa: number | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const effective = getEffectivePrice(priceFcfa, promoPriceFcfa);
  const discount = getDiscountPercent(priceFcfa, promoPriceFcfa);
  const mainClass =
    size === 'lg'
      ? 'text-2xl font-semibold text-[#0F172A]'
      : size === 'sm'
      ? 'text-sm font-semibold text-[#0F172A]'
      : 'text-[15px] font-semibold text-[#0F172A]';

  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 tabular-nums">
      <span className={`${mainClass} font-mono-num`}>{formatFcfa(effective)}</span>
      {discount !== null && (
        <>
          <span className="text-xs text-[#64748B] line-through font-mono-num">
            {formatFcfa(priceFcfa)}
          </span>
          <span className="text-xs font-medium text-[#B91C1C]">-{discount}%</span>
        </>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 border border-[#E2E8F0] rounded-[14px] bg-white">
      <div className="w-12 h-12 rounded-full bg-[#F1F5F9] flex items-center justify-center text-[#475569] mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-[#0F172A] mb-1.5">{title}</h3>
      <p className="text-sm text-[#475569] max-w-md mb-6">{description}</p>
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border border-[#E2E8F0] rounded-[14px] shadow-xl overflow-hidden modal-print-unlock`}
          >
            <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] shrink-0">
              <h2 className="text-base font-semibold text-[#0F172A]">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fenêtre"
                className="p-2 -mr-2 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5 modal-print-unlock">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-start gap-3 bg-[#0F172A] text-white px-4 py-3 rounded-[10px] shadow-lg text-sm"
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
            {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
            {t.tone === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.title}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Fermer"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
