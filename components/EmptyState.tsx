import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  message: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message }) => {
  return (
    <div className="text-center p-12">
      <div className="flex items-center justify-center w-16 h-16 mx-auto bg-gray-100 rounded-full">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-textPrimary">{title}</h3>
      <p className="mt-1 text-textSecondary">{message}</p>
    </div>
  );
};
