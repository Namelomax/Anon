"use client";

import { useRef } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import styles from "./PublicPage.module.css";

type PublicMobileMenuProps = {
  links: ReadonlyArray<{ href: string; label: string }>;
  action: { href: string; label: string };
  login?: boolean;
};

export default function PublicMobileMenu({ links, action, login = false }: PublicMobileMenuProps) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };

  return (
    <details
      ref={menuRef}
      className={styles.mobileMenu}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          closeMenu();
          menuRef.current?.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label="Меню" className={styles.menuToggle}>
        <Menu size={22} className={styles.menuOpenIcon} aria-hidden="true" />
        <X size={22} className={styles.menuCloseIcon} aria-hidden="true" />
      </summary>
      <nav aria-label="Мобильная навигация">
        {links.map((link) => <Link key={link.href} href={link.href} onClick={closeMenu}>{link.label}</Link>)}
        <Link href={action.href} onClick={closeMenu}>{action.label}</Link>
        {login && <Link href="/login" onClick={closeMenu}>Войти</Link>}
      </nav>
    </details>
  );
}
