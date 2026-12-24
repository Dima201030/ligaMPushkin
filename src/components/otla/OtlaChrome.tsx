"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  canAccessOrganizer,
  fetchSession,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "@/lib/api/auth";
import { CLUB, publicCategories, publicCategoryName } from "@/lib/domain";
import type { Category, CategorySlug } from "@/lib/types";
import { ArrowIcon, OtlaMark } from "./icons";

const NAV = [
  { href: "/tournaments", label: "Календарь", key: "tournaments" },
  { href: "/rating", label: "Рейтинг", key: "rating" },
  { href: "/players", label: "Игрок", key: "player" },
  { href: "/about", label: "О лиге", key: "about" },
] as const;

function navActive(pathname: string, key: string) {
  if (key === "tournaments") return pathname.startsWith("/tournaments") || pathname.startsWith("/archive");
  if (key === "rating") return pathname.startsWith("/rating");
  if (key === "player") return pathname.startsWith("/players");
  if (key === "about") return pathname.startsWith("/about") || pathname.startsWith("/rules");
  return false;
}

export function OtlaChrome({
  children,
  registerCategories = publicCategories(),
}: {
  children: React.ReactNode;
  registerCategories?: Category[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register" | null>(null);
  const [sessionName, setSessionName] = useState<string | null>(null);
  const [organizer, setOrganizer] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    fetchSession()
      .then((session) => {
        if (!session) {
          setSessionName(null);
          setOrganizer(false);
          return;
        }
        const name = `${session.user.firstName} ${session.user.lastName}`.trim();
        setSessionName(name || session.user.email);
        setOrganizer(canAccessOrganizer(session));
      })
      .catch(() => {
        setSessionName(null);
        setOrganizer(false);
      });
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.add("otla-js");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (el: HTMLElement) => el.classList.add("is-in");
    const pending = () => Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    if (reduce || !("IntersectionObserver" in window)) {
      pending().forEach(show);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            show(entry.target as HTMLElement);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    const watch = () => pending().forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    const fallback = window.setTimeout(() => pending().forEach(show), 2400);
    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(fallback);
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setAuthMode(null);
      setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAuthMode(null);
  }, [pathname]);

  useEffect(() => {
    const scrollToHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const frame = window.requestAnimationFrame(scrollToHash);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle("no-scroll", menuOpen || Boolean(authMode));
    return () => document.body.classList.remove("no-scroll");
  }, [menuOpen, authMode]);

  async function onLogout() {
    await logoutAccount().catch(() => undefined);
    setSessionName(null);
    setOrganizer(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="otla-site" data-page={pathname === "/" ? "index" : pathname.slice(1).split("/")[0]}>
      <a href="#main" className="skip-link">
        К содержанию
      </a>
      <header className={`site-head${scrolled ? " is-scrolled" : ""}`} id="siteHead">
        <div className="wrap head-in">
          <Link className="brand" href="/" aria-label="OTLA — на главную">
            <OtlaMark />
            <span className="brand-word">OTLA</span>
          </Link>
          <nav className="nav-desktop" aria-label="Основная навигация">
            {NAV.map((item) => {
              const active = navActive(pathname, item.key);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={active ? "is-active" : undefined}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="head-right">
            <span className="head-season">Сезон {CLUB.season}</span>
            {sessionName ? (
              <>
                <Link className="link-btn" href={organizer ? "/organizer" : "/cabinet"}>
                  {organizer ? "Кабинет" : "Профиль"}
                </Link>
                <button className="btn btn-sm btn-primary" type="button" onClick={onLogout}>
                  Выйти
                </button>
              </>
            ) : (
              <>
                <button className="link-btn" type="button" onClick={() => setAuthMode("login")}>
                  Войти
                </button>
                <button className="btn btn-sm btn-primary" type="button" onClick={() => setAuthMode("register")}>
                  Записаться <ArrowIcon />
                </button>
              </>
            )}
            <button
              className="burger"
              id="burger"
              type="button"
              aria-label="Открыть меню"
              aria-expanded={menuOpen}
              aria-controls="mmenu"
              onClick={() => setMenuOpen(true)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <div className={`mmenu${menuOpen ? " is-open" : ""}`} id="mmenu" aria-hidden={!menuOpen}>
        <div className="mmenu-top">
          <Link className="brand" href="/" onClick={() => setMenuOpen(false)}>
            <OtlaMark />
            <span className="brand-word">OTLA</span>
          </Link>
          <button className="mmenu-close" id="mmenuClose" type="button" aria-label="Закрыть меню" onClick={() => setMenuOpen(false)}>
            &times;
          </button>
        </div>
        <nav className="mmenu-nav" aria-label="Мобильная навигация">
          {NAV.map((item, index) => (
            <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
              <small>0{index + 1}</small>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mmenu-foot">
          {sessionName ? (
            <>
              <Link className="btn btn-primary" href={organizer ? "/organizer" : "/cabinet"} onClick={() => setMenuOpen(false)}>
                Открыть кабинет <ArrowIcon />
              </Link>
              <button className="btn" type="button" onClick={onLogout}>
                Выйти
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setAuthMode("register");
                }}
              >
                Записаться в лигу <ArrowIcon />
              </button>
              <button
                className="btn"
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setAuthMode("login");
                }}
              >
                Войти в кабинет
              </button>
            </>
          )}
          <div className="mmenu-meta">
            <span>Сезон {CLUB.season}</span>
            <span>OTLA</span>
          </div>
        </div>
      </div>

      {children}

      <footer className="site-foot">
        <div className="wrap">
          <div className="foot-top">
            <div className="foot-lead">
              <Link className="brand" href="/" aria-label="OTLA — на главную">
                <OtlaMark />
                <span className="brand-word">OTLA</span>
              </Link>
              <p>Open Tennis League Association — открытая лига взрослого любительского тенниса. Турниры, рейтинг и матчи без лишней бюрократии.</p>
            </div>
            <div className="foot-col">
              <h4>Лига</h4>
              <ul>
                <li><Link href="/tournaments">Календарь</Link></li>
                <li><Link href="/rating">Рейтинг</Link></li>
                <li><Link href="/players">Игроки</Link></li>
                <li><Link href="/clubs">Клубы</Link></li>
              </ul>
            </div>
            <div className="foot-col">
              <h4>Игрокам</h4>
              <ul>
                <li><Link href="/about#join">Как попасть в лигу</Link></li>
                <li><Link href="/rules">Регламент</Link></li>
                <li><Link href="/rating#how">Как считается рейтинг</Link></li>
                <li><Link href="/news">Журнал</Link></li>
              </ul>
            </div>
            <div className="foot-col">
              <h4>Связь</h4>
              <ul>
                <li><Link href="/about">Организаторам</Link></li>
                <li><Link href="/contacts">Контакты</Link></li>
                <li><a href={CLUB.telegramUrl}>Telegram</a></li>
                <li><Link href="/">otla.space</Link></li>
              </ul>
            </div>
          </div>
          <div className="foot-word" aria-hidden="true"><span>OTLA</span></div>
          <div className="foot-bottom">
            <span>© {CLUB.season} OTLA · Open Tennis League Association</span>
            <span>
              <Link href="/privacy">Конфиденциальность</Link>
              {" · "}
              <Link href="/terms">Соглашение</Link>
            </span>
          </div>
        </div>
      </footer>

      {authMode ? (
        <OtlaAuthModal
          mode={authMode}
          onMode={setAuthMode}
          onClose={() => setAuthMode(null)}
          registerCategories={registerCategories}
        />
      ) : null}
    </div>
  );
}

function OtlaAuthModal({
  mode,
  onMode,
  onClose,
  registerCategories,
}: {
  mode: "login" | "register";
  onMode: (mode: "login" | "register") => void;
  onClose: () => void;
  registerCategories: Category[];
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState<CategorySlug>("rookies");

  async function onLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!email || !password) {
      setNote("Заполните email и пароль.");
      return;
    }
    setBusy(true);
    const result = await loginAccount(email, password);
    setBusy(false);
    if (result.ok) {
      const session = await fetchSession();
      onClose();
      router.push(session && canAccessOrganizer(session) ? "/organizer" : "/cabinet");
      router.refresh();
      return;
    }
    setNote(result.message || "Не удалось войти.");
  }

  async function onRegister(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName") ?? "").trim();
    const lastName = String(form.get("lastName") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const consentPdn = form.get("consentPdn") === "on";
    const consentPublic = form.get("consentPublic") === "on";
    if (!firstName || !lastName || !email) {
      setNote("Заполните имя, фамилию и email.");
      return;
    }
    if (password.length < 8) {
      setNote("Пароль должен содержать минимум 8 символов.");
      return;
    }
    if (!consentPdn || !consentPublic) {
      setNote("Нужны согласия на обработку данных и публикацию профиля.");
      return;
    }
    setBusy(true);
    const result = await registerAccount({
      firstName,
      lastName,
      email,
      password,
      level,
      consentPdn,
      consentPublicProfile: consentPublic,
    });
    setBusy(false);
    if (!result.ok) {
      setNote(result.error);
      return;
    }
    setNote("Заявка отправлена. Подтвердите email по ссылке из письма.");
  }

  return (
    <div className="auth" id="auth" role="dialog" aria-modal="true" aria-labelledby="authTitle">
      <div className="auth-backdrop" onClick={onClose} />
      <div className="auth-card">
        <button className="auth-close" type="button" aria-label="Закрыть" onClick={onClose}>
          &times;
        </button>
        <div className="eyebrow eyebrow--plain">Кабинет игрока</div>
        <div className="auth-tabs" role="tablist">
          <button type="button" role="tab" data-tab="login" className={mode === "login" ? "is-active" : undefined} onClick={() => { setNote(""); onMode("login"); }}>
            Вход
          </button>
          <button type="button" role="tab" data-tab="register" className={mode === "register" ? "is-active" : undefined} onClick={() => { setNote(""); onMode("register"); }}>
            Регистрация
          </button>
        </div>
        <h3 className="auth-title" id="authTitle">{mode === "login" ? "Вход в лигу" : "Заявка в лигу"}</h3>
        <p className="auth-sub">
          {mode === "login"
            ? "Кабинет игрока: заявки, матчи и рейтинг в одном месте."
            : "Создайте профиль, подтвердите уровень — и выходите на корт."}
        </p>

        {mode === "login" ? (
          <form className="auth-form" onSubmit={onLogin}>
            <div className="field">
              <label htmlFor="loginEmail">Email</label>
              <input id="loginEmail" name="email" type="email" placeholder="name@example.com" autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="loginPass">Пароль</label>
              <input id="loginPass" name="password" type="password" placeholder="••••••••" autoComplete="current-password" />
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Проверяем…" : "Войти"} <ArrowIcon />
            </button>
            <p className="auth-note">
              {note || (
                <>
                  Нет аккаунта? Выберите «Регистрация» выше.{" "}
                  <Link href="/forgot-password">Забыли пароль?</Link>
                </>
              )}
            </p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={onRegister}>
            <div className="field">
              <label htmlFor="regFirst">Имя</label>
              <input id="regFirst" name="firstName" type="text" autoComplete="given-name" />
            </div>
            <div className="field">
              <label htmlFor="regLast">Фамилия</label>
              <input id="regLast" name="lastName" type="text" autoComplete="family-name" />
            </div>
            <div className="field">
              <label htmlFor="regEmail">Email</label>
              <input id="regEmail" name="email" type="email" placeholder="name@example.com" autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="regLevel">Уровень игры</label>
              <select id="regLevel" value={level} onChange={(event) => setLevel(event.target.value as CategorySlug)}>
                {registerCategories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {publicCategoryName(category.slug)} — {category.note}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="regPass">Пароль</label>
              <input id="regPass" name="password" type="password" placeholder="Минимум 8 символов" autoComplete="new-password" />
            </div>
            <label className="auth-note">
              <input type="checkbox" name="consentPdn" /> Согласие на обработку персональных данных
            </label>
            <label className="auth-note">
              <input type="checkbox" name="consentPublic" /> Согласие на публикацию профиля и результатов
            </label>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Отправляем…" : "Отправить заявку"} <ArrowIcon />
            </button>
            <p className="auth-note">{note || "Организатор подтверждает профиль и открывает запись на турниры."}</p>
          </form>
        )}
      </div>
    </div>
  );
}
