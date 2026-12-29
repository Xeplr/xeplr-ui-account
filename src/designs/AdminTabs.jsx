import { NavLink } from 'react-router-dom';
import { adminPageList } from '../adminPaths.js';
import './admin.css';

/**
 * The admin view's own navigation: User Roles · Access Matrix · Master
 * Settings, one click apart. Rendered at the top of each admin page's design.
 * `pages`: the ones this person has (the controllers' adminPages — Master
 * Settings is the Super Admin's); every page when not given.
 */
export default function AdminTabs({ pages }) {
  return (
    <nav className="xeplr-admin-pages" aria-label="Admin pages">
      {(pages || adminPageList()).map(function(page) {
        return (
          <NavLink key={page.key} to={page.path} end
            className={function(s) { return 'xeplr-admin-page-link' + (s.isActive ? ' xeplr-admin-page-link-active' : ''); }}>
            {page.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
