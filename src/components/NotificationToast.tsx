import React from 'react';
import { Bell, X } from 'lucide-react';

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
}

interface NotificationToastProps {
  notifications: Notification[];
  onDismiss: (id: string) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({ notifications, onDismiss }) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {notifications.map((n) => (
        <div key={n.id} className="pointer-events-auto bg-white border-l-4 border-violet-600 rounded-lg shadow-xl p-4 w-80 animate-fade-in-up flex justify-between items-start">
          <div className="flex gap-3">
            <div className="mt-1 text-violet-600">
              <Bell size={18} />
            </div>
            <div>
              <h4 className="font-bold text-gray-800 text-sm">{n.title}</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{n.message}</p>
            </div>
          </div>
          <button onClick={() => onDismiss(n.id)} className="text-gray-400 hover:text-gray-600">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};