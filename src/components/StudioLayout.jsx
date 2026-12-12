import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Sprout } from "lucide-react";
import { Mark, useApp } from "../lib";

export function StudioLayout({ tab, setTab, tabs, children }) {
  const { user } = useApp();
  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <div className="studio-label">
          <Mark size={31} />
          <div>
            <strong>The Vault Studio</strong>
            <span>A LITTLE BEHIND THE SCENES</span>
          </div>
        </div>
        <div className="workspace-nav-label">YOUR WORKSPACE</div>
        <nav>
          {tabs.map(([id, Icon, label]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon size={18} strokeWidth={1.7} />
              {label}
              {tab === id && <span className="little-dot" />}
            </button>
          ))}
        </nav>
        <div className="workspace-sidebar-bottom">
          <Sprout size={26} strokeWidth={1.3} />
          <p>
            A little more intentional.
            <br />
            In everything we build.
          </p>
          <Link to="/vault">
            Back to my vault <ArrowUpRight size={15} />
          </Link>
          <div className="workspace-user">
            <span className="avatar">{user.name[0]}</span>
            <span>
              <strong>{user.name}</strong>
              <small>Administrator</small>
            </span>
          </div>
        </div>
      </aside>
      <div className="workspace-main">{children}</div>
    </div>
  );
}
