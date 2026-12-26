import Link from "next/link";
import type { ReactNode } from "react";
import PublicMobileMenu from "./PublicMobileMenu";
import styles from "./PublicPage.module.css";

const navLinks = [
  { href: "/guides", label: "Руководства" },
  { href: "/pricing", label: "Тарифы" },
  { href: "/developers", label: "API" },
  { href: "/on-premise", label: "Внедрение" },
];

export default function PublicPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark}>a<span>.</span></span>
          AnonAI
        </Link>

        <nav className={styles.desktopNav} aria-label="Основная навигация">
          {navLinks.map((link) => <Link key={link.href} href={link.href}>{link.label}</Link>)}
        </nav>

        <Link className={styles.headerButton} href="/register">Начать работу</Link>

        <PublicMobileMenu links={navLinks} action={{ href: "/register", label: "Начать работу" }} />
      </header>

      <main className={styles.main}>
        <nav className={styles.breadcrumb} aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{title}</span>
        </nav>

        <div className={styles.hero}>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>

        <article className={styles.content}>{children}</article>
      </main>

      <footer className={styles.footer}>
        <Link className={styles.brand} href="/">
          <span className={styles.brandMark}>a<span>.</span></span>
          AnonAI
        </Link>
        <nav aria-label="Ссылки в подвале">
          <Link href="/">Главная</Link>
          <Link href="/pricing">Тарифы</Link>
          <Link href="/developers">API для разработчиков</Link>
          <Link href="/on-premise">Внедрение</Link>
          <Link href="/legal">Правовая информация</Link>
          <Link href="/legal/privacy">Конфиденциальность</Link>
        </nav>
      </footer>
    </div>
  );
}
