import { AlertTriangle, X } from 'lucide-react';

interface Props {
  message: string;
  onDismiss: () => void;
}

export default function ErrorBanner({ message, onDismiss }: Props) {
  return (
    <div className="w-full max-w-2xl mx-auto flex items-start gap-3 bg-red-500/10 border border-red-500/25 text-red-300 px-4 py-3 rounded-xl text-sm animate-fade-in">
      <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-400" />
      <span className="flex-1">{message}</span>
      <button onClick={onDismiss} className="text-red-400/70 hover:text-red-300 shrink-0">
        <X size={14} />
      </button>
    </div>
  );
}
