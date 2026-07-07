import { Loader2 } from 'lucide-react';

/**
 * Reusable loading spinner.
 * @param {string} message - Optional text shown below the spinner
 * @param {'sm' | 'md' | 'lg'} size - Spinner size variant
 */
const Loader = ({ message = 'Loading...', size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3 animate-fadeIn">
      <Loader2 className={`${sizeClasses[size]} text-primary-600 animate-spinSlow`} />
      {message && <p className="text-sm text-gray-500">{message}</p>}
    </div>
  );
};

export default Loader;