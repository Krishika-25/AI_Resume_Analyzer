import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Target } from 'lucide-react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/job-match', label: 'Job Match', icon: Target },
];

const Sidebar = () => {
  return (
    <aside className="w-16 sm:w-56 bg-white border-r border-gray-200 h-[calc(100vh-4rem)] sticky top-16 flex flex-col py-4 shrink-0">
      <nav className="flex flex-col gap-1 px-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors justify-center sm:justify-start ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;