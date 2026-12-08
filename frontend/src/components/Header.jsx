
import { Search, Bell, ChevronDown } from "lucide-react";

export default function Header({ activePage }) {
  return (
    <header className="top-header">
      <div className="breadcrumb">
        <span>DataIQ</span>
        <span className="breadcrumb-divider">/</span>
        <strong>{activePage}</strong>
      </div>

      <div className="header-actions">
        <button className="header-icon" aria-label="Search">
          <Search size={19} />
        </button>

        <button className="header-icon notification-button" aria-label="Notifications">
          <Bell size={19} />
          <span className="notification-dot" />
        </button>

        <div className="header-divider" />

        <button className="profile-button">
          <div className="profile-avatar">R</div>
          <div className="profile-info">
            <strong>Researcher</strong>
            <span>Workspace</span>
          </div>
          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  );
}
