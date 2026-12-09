import { Link } from "react-router-dom";
import { useLocation } from "react-router-dom";

export function SiteHeader() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/repeat/study")) return null;

  return (
    <header className="border-b border-[#38444d] bg-[#15202b]/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          to="/repeat"
          className="text-lg font-semibold tracking-tight text-[#f7f9f9] hover:text-[#1d9bf0]"
        >
          chessrepeats
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          <Link
            to="/"
            className="text-[#8899a6] hover:text-[#f7f9f9]"
          >
            Home
          </Link>
          <Link
            to="/repeat"
            className="text-[#8899a6] hover:text-[#f7f9f9]"
          >
            Decks
          </Link>
          <Link
            to="/repeat/settings"
            className="text-[#8899a6] hover:text-[#f7f9f9]"
          >
            Settings
          </Link>
        </nav>
      </div>
    </header>
  );
}
