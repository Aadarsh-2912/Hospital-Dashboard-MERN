import { Link } from "react-router-dom";

export const LogoMark = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className="logo-mark">
    <rect width="34" height="34" rx="10" fill="var(--ink)" />
    <path d="M10.5 11.5h13l-13 11h13" fill="none" stroke="var(--bg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="25" cy="24.5" r="2.4" fill="var(--accent)" />
  </svg>
);

const Logo = ({ to = "/" }) => (
  <Link to={to} className="logo" aria-label="ZeeCare home">
    <LogoMark />
    <span className="logo-word">zeecare</span>
  </Link>
);

export default Logo;
