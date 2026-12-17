import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? "bg-ink text-white" : "hover:bg-page"}`;

const LINKS = [
  ["/", "Dashboard", true],
  ["/transactions", "Transactions"],
  ["/accounts", "Accounts"],
  ["/budgets", "Budgets"],
  ["/goals", "Goals"],
  ["/calculator", "Calculator"],
  ["/reports", "Reports"],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="border-b border-line bg-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold">
          <img src="/assets/logo.svg" alt="" className="h-7 w-7" />
          FinanceFlow
        </Link>
        {user ? (
          <div className="flex flex-wrap items-center gap-1">
            {LINKS.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>{label}</NavLink>
            ))}
            <NavLink to="/profile" className="ml-1" aria-label="Profile">
              <img src="/assets/avatar-placeholder.svg" alt="" className="h-8 w-8 rounded-full" />
            </NavLink>
            <button className="btn-quiet ml-1" onClick={() => { logout(); navigate("/login"); }}>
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
