import Link from "next/link";
import { Glasses, UserRound } from "lucide-react";
import { getUserSessionFromCookies } from "@/lib/user-session";
import { SITE_NAME_PARTS } from "@/lib/site-config";
import { AskQuestionMenu } from "@/components/AskQuestionMenu";

const NAV = [
  { href: "/lenses", label: "Каталог линз" },
  { href: "/frames", label: "Оправы" },
];

export async function Header() {
  const session = await getUserSessionFromCookies();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="site-logo">
          <div className="site-logo__icon">
            <Glasses size={20} />
          </div>
          <span className="site-logo__text">
            {SITE_NAME_PARTS.first}
            <span className="site-logo__accent">{SITE_NAME_PARTS.second}</span>
          </span>
        </Link>

        <nav className="site-nav">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="site-nav__link">
              {item.label}
            </Link>
          ))}
          {session?.isAdmin ? (
            <Link href="/admin" className="site-nav__account">
              <UserRound size={16} />
              <span>Заказы</span>
            </Link>
          ) : session ? (
            <Link href="/my-orders" className="site-nav__account">
              <UserRound size={16} />
              <span>Мои заказы</span>
            </Link>
          ) : (
            <Link href="/login" className="site-nav__account">
              <UserRound size={16} />
              <span>Вход</span>
            </Link>
          )}
          <Link href="/order" className="site-nav__btn">
            Заказать
          </Link>
          <AskQuestionMenu />
        </nav>
      </div>
    </header>
  );
}
