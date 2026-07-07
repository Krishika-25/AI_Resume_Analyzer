import { useNavigate } from 'react-router-dom';
import { FileText, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { getNameInitials } from '../utils/formatters';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Something went wrong while logging out');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="bg-primary-600 rounded-lg p-1.5">
          <FileText className="w-5 h-5 text-white" />
        </div>
        <span className="font-semibold text-gray-900 text-lg hidden sm:inline">
          AI Resume Analyzer
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-sm font-medium text-gray-900">{user?.name}</span>
          <span className="text-xs text-gray-500">{user?.email}</span>
        </div>

        <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 font-semibold flex items-center justify-center text-sm">
          {getNameInitials(user?.name)}
        </div>

        <button
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;