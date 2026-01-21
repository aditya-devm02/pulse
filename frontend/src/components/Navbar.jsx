import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadgeClass = () => {
    switch (user?.role) {
      case 'admin':
        return 'role-badge role-badge-admin';
      case 'editor':
        return 'role-badge role-badge-editor';
      case 'viewer':
        return 'role-badge role-badge-viewer';
      default:
        return 'role-badge';
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          Pulse
        </Link>
        <div className="navbar-links">
          <Link to="/">Dashboard</Link>
          <Link to="/videos">Video Library</Link>
          {user?.role === 'admin' && (
            <Link to="/users" className="user-mgmt-link">
              👥 User Management
            </Link>
          )}
          <div className="navbar-user">
            <span className="username-display">{user?.username}</span>
            <span className={getRoleBadgeClass()}>{user?.role}</span>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
