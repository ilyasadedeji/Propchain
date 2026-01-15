// client/src/components/Loading.tsx
import React from 'react';
import { Building2 } from 'lucide-react';

interface LoadingProps {
  fullScreen?: boolean;
  message?: string;
}

const Loading: React.FC<LoadingProps> = ({ fullScreen = true, message = 'Loading...' }) => {
  const content = (
    <div className="flex flex-col items-center justify-center">
      <div className="relative">
        <div className="w-16 h-16 bg-primary-100 rounded-lg flex items-center justify-center animate-pulse">
          <Building2 className="w-8 h-8 text-primary-600" />
        </div>
        <div className="absolute inset-0 border-4 border-primary-600 border-t-transparent rounded-lg animate-spin"></div>
      </div>
      {message && (
        <p className="text-gray-600 mt-4 font-medium animate-pulse">{message}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        {content}
      </div>
    );
  }

  return <div className="py-12">{content}</div>;
};

export default Loading;