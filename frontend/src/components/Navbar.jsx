import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? "bg-ink text-white" : "hover:bg-page"}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-line bg-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <span className="text-lg font-extrabold">FinanceFlow</span>
        {user ? (
          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" end className={linkClass}>Dashboard</NavLink>
            <NavLink to="/transactions" className={linkClass}>Transactions</NavLink>
            <NavLink to="/budgets" className={linkClass}>Budgets</NavLink>
            <button
              className="btn-quiet ml-2"
              onClick={() => { logout(); navigate("/login"); }}
            >
              Log out
            </button>
          </div>
        ) : (
          <div className="flex gap-1">
            <NavLink to="/login" className={linkClass}>Log in</NavLink>
            <NavLink to="/register" className={linkClass}>Sign up</NavLink>
          </div>
        )}
      </nav>
    </header>
  );
}
