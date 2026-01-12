
import React from 'react';
import { Button } from './Button';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmText = 'Bestätigen',
  cancelText = 'Abbrechen',
  onConfirm,
  onCancel,
  isLoading = false
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
        onClick={isLoading ? undefined : onCancel}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-sm bg-[#18181b] rounded-2xl border border-gray-800 shadow-2xl p-6 animate-scale-in">
        <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
        <p className="text-gray-400 text-sm mb-6 leading-relaxed">
          {description}
        </p>

        <div className="flex gap-3 justify-end">
          <Button 
            variant="ghost" 
            onClick={onCancel}
            disabled={isLoading}
            className="text-sm py-2 px-4"
          >
            {cancelText}
          </Button>
          <Button 
            variant="danger" 
            onClick={onConfirm}
            isLoading={isLoading}
            className="text-sm py-2 px-4"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

























