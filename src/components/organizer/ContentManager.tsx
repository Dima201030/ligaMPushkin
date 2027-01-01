"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  MapPin,
  Newspaper,
  Pencil,
  Plus,
  Tent,
  Trophy,
  Users,
} from "lucide-react";
import type { NewsImage } from "@/lib/types";
import { cn, formatDateShort, timeAgo } from "@/lib/utils";
import {
  createEvent,
  createNews,
  updateEventStatus,
  updateNewsStatus,
} from "@/lib/api/organizer-content";
import { CONTENT_LIMITS, validateEventFields, validateNewsFields } from "@/lib/tournament-limits";
import { DemoNote } from "./OrganizerUI";
import { PublicationEditor } from "./PublicationEditor";

interface NewsRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  images: NewsImage[];
  tag: string;
  author: string;
  publishedAt: string;
  readingTime: number;
  coverUrl: string;
  status?: string;
}

interface EventRow {
  id: string;
  slug: string;
  title: string;
  kind: "tournament" | "camp" | "school" | "club";
  startsAt: string;
  location: string;
  seatsLeft?: number;
  status?: string;
}

const KIND = {
  tournament: { label: "Турнир", icon: Trophy },
  camp: { label: "Кэмп", icon: Tent },
  school: { label: "Школа", icon: GraduationCap },
  club: { label: "Сообщество", icon: Users },
} as const;

export function ContentManager({ news, events }: { news: NewsRow[]; events: EventRow[] }) {
  const [newsRows, setNewsRows] = useState(news);
  const [eventRows, setEventRows] = useState(events);
  const [tab, setTab] = useState<"news" | "events">("news");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editing, setEditing] = useState<NewsRow | null>(null);

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<EventRow["kind"]>("club");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    setNewsRows(news);
  }, [news]);
  useEffect(() => {
    setEventRows(events);
  }, [events]);

  const archivedNews = useMemo(
    () => new Set(newsRows.filter((item) => item.status === "archived" || item.status === "draft").map((item) => item.id)),
    [newsRows],
  );
  const archivedEvents = useMemo(
    () => new Set(eventRows.filter((item) => item.status === "archived" || item.status === "draft").map((item) => item.id)),
    [eventRows],
  );

  async function toggleNews(post: NewsRow) {
    const next = archivedNews.has(post.id) ? "published" : "archived";
    setBusy(true);
    setError(null);
    const result = await updateNewsStatus(post.id, next);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice(next === "published" ? `«${post.title}» опубликовано.` : `«${post.title}» снято с публикации.`);
    setNewsRows((current) => current.map((item) => (item.id === post.id ? { ...item, status: next } : item)));
  }

  async function toggleEvent(event: EventRow) {
    const next = archivedEvents.has(event.id) ? "published" : "archived";
    setBusy(true);
    setError(null);
    const result = await updateEventStatus(event.id, next);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice(next === "published" ? `«${event.title}» снова на сайте.` : `«${event.title}» скрыто.`);
    setEventRows((current) => current.map((item) => (item.id === event.id ? { ...item, status: next } : item)));
  }

  async function submitComposer(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setError(null);
    setNotice(null);
    if (tab === "news") {
      const fieldErrors = validateNewsFields({ title, excerpt, body });
      const first = Object.values(fieldErrors)[0];
      if (first) {
        setError(first);
        return;
      }
      setBusy(true);
      const result = await createNews({
        title: title.trim(),
        excerpt: excerpt.trim() || title.trim(),
        body: body
          .split(/\n{2,}/)
          .map((part) => part.trim())
          .filter(Boolean),
        status: "published",
      });
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(`Новость «${result.news.title}» опубликована.`);
      setNewsRows((current) => [
        {
          id: result.news.id,
          slug: result.news.slug,
          title: result.news.title,
          excerpt: result.news.excerpt,
          body: result.news.body,
          images: result.news.images ?? [],
          tag: result.news.tag,
          author: result.news.author,
          publishedAt: result.news.publishedAt,
          readingTime: result.news.readingTime,
          coverUrl: result.news.coverUrl,
          status: "published",
        },
        ...current,
      ]);
    } else {
      const fieldErrors = validateEventFields({
        title,
        description: body,
        location,
        startsAt,
      });
      const first = Object.values(fieldErrors)[0];
      if (first) {
        setError(first);
        return;
      }
      setBusy(true);
      const iso = startsAt ? new Date(startsAt).toISOString() : new Date().toISOString();
      const result = await createEvent({
        title: title.trim(),
        kind,
        description: body.trim() || excerpt.trim() || title.trim(),
        startsAt: iso,
        location: location.trim(),
        status: "published",
      });
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(`Событие «${result.event.title}» опубликовано.`);
      setEventRows((current) => [
        {
          id: result.event.id,
          slug: result.event.slug,
          title: result.event.title,
          kind: result.event.kind,
          startsAt: result.event.startsAt,
          location: result.event.location,
          seatsLeft: result.event.seatsLeft,
          status: "published",
        },
        ...current,
      ]);
    }
    setTitle("");
    setExcerpt("");
    setBody("");
    setComposerOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => setTab("news")}
            className={cn(
              "inline-flex items-baseline gap-1.5 text-[0.64rem] uppercase tracking-[0.12em] transition-colors",
              tab === "news"
                ? "text-ink underline decoration-1 underline-offset-[6px]"
                : "text-ink-muted hover:text-ink",
            )}
          >
            <Newspaper className="size-3.5 self-center" aria-hidden="true" />
            Новости
            <span className="text-[0.55rem] tabular-nums text-ink-faint">{newsRows.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("events")}
            className={cn(
              "inline-flex items-baseline gap-1.5 text-[0.64rem] uppercase tracking-[0.12em] transition-colors",
              tab === "events"
                ? "text-ink underline decoration-1 underline-offset-[6px]"
                : "text-ink-muted hover:text-ink",
            )}
          >
            <CalendarDays className="size-3.5 self-center" aria-hidden="true" />
            События
            <span className="text-[0.55rem] tabular-nums text-ink-faint">{eventRows.length}</span>
          </button>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm ml-auto"
          onClick={() => {
            setEditing(null);
            setComposerOpen((value) => !value);
          }}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {tab === "news" ? "Новая публикация" : "Новое событие"}
        </button>
      </div>

      {editing ? (
        <PublicationEditor
          post={{
            id: editing.id,
            slug: editing.slug,
            title: editing.title,
            excerpt: editing.excerpt,
            body: editing.body,
            tag: editing.tag,
            author: editing.author,
            status: editing.status ?? "published",
            coverUrl: editing.coverUrl,
            images: editing.images,
          }}
          onClose={() => setEditing(null)}
          onSaved={(message, saved) => {
            setEditing(null);
            setNotice(message);
            if (saved) {
              setNewsRows((current) =>
                current.map((item) =>
                  item.id === saved.id
                    ? {
                        ...item,
                        title: saved.title,
                        excerpt: saved.excerpt,
                        body: saved.body,
                        tag: saved.tag,
                        author: saved.author,
                        status: saved.status,
                        coverUrl: saved.coverUrl,
                        images: saved.images,
                      }
                    : item,
                ),
              );
            }
          }}
        />
      ) : composerOpen && (
        <form onSubmit={submitComposer} className="space-y-3 border-y border-line py-4">
          <label className="block">
            <span className="field-label">Заголовок</span>
            <input
              className="field"
              value={title}
              maxLength={CONTENT_LIMITS.titleMax}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          {tab === "news" ? (
            <>
              <label className="block">
                <span className="field-label">Лид</span>
                <input
                  className="field"
                  value={excerpt}
                  maxLength={CONTENT_LIMITS.excerptMax}
                  onChange={(e) => setExcerpt(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="field-label">Текст (абзацы через пустую строку)</span>
                <textarea
                  className="field min-h-[120px]"
                  value={body}
                  maxLength={CONTENT_LIMITS.newsBodyMax}
                  onChange={(e) => setBody(e.target.value)}
                />
                <span className="mt-1 block text-[0.62rem] tabular-nums text-ink-faint">
                  {body.trim().length}/{CONTENT_LIMITS.newsBodyMax}
                </span>
              </label>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="field-label">Тип</span>
                  <select className="field" value={kind} onChange={(e) => setKind(e.target.value as EventRow["kind"])}>
                    {Object.entries(KIND).map(([value, meta]) => (
                      <option key={value} value={value}>{meta.label}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="field-label">Дата и время</span>
                  <input
                    type="datetime-local"
                    className="field"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    required
                  />
                </label>
                <label className="block">
                  <span className="field-label">Место</span>
                  <input
                    className="field"
                    value={location}
                    maxLength={CONTENT_LIMITS.eventLocationMax}
                    placeholder="Площадка и город"
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </label>
              </div>
              <label className="block">
                <span className="field-label">Описание</span>
                <textarea
                  className="field min-h-[96px]"
                  value={body}
                  maxLength={CONTENT_LIMITS.eventDescriptionMax}
                  onChange={(e) => setBody(e.target.value)}
                />
                <span className="mt-1 block text-[0.62rem] tabular-nums text-ink-faint">
                  {body.trim().length}/{CONTENT_LIMITS.eventDescriptionMax}
                </span>
              </label>
            </>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy || !title.trim()}>
            {busy ? "Публикуем…" : "Опубликовать"}
          </button>
        </form>
      )}

      {tab === "news" ? (
        <div className="border-y border-line">
          {newsRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-muted">Новостей пока нет.</p>
          ) : (
            <ul className="divide-y divide-line">
              {newsRows.map((post) => {
                const isHidden = archivedNews.has(post.id);
                return (
                  <Switchable kind="news" itemKey={post.id} key={post.id}>
                  <li className="flex flex-wrap items-center gap-4 py-3.5">
                    <div className="h-12 w-16 shrink-0 overflow-hidden bg-navy">
                      {post.coverUrl.startsWith("/api/files/") || post.coverUrl.includes("/api/files/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={post.coverUrl} alt="" className="size-full object-contain" loading="lazy" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="badge badge-neutral text-[0.55rem]">{post.tag}</span>
                        <span className={cn("badge text-[0.55rem]", isHidden ? "badge-warning" : "badge-positive")}>
                          {isHidden ? "Снято с публикации" : "Опубликовано"}
                        </span>
                      </div>
                      <Link
                        href={`/news/${post.slug}`}
                        className="mt-1 block truncate text-[0.8rem] font-medium text-ink transition-opacity hover:opacity-60"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-0.5 text-[0.62rem] text-ink-muted">
                        {post.author} · {post.publishedAt ? formatDateShort(post.publishedAt) : "черновик"} · {post.readingTime} мин
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="grid size-8 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink"
                        onClick={() => {
                          setEditing(post);
                          setComposerOpen(false);
                        }}
                        title="Редактировать публикацию"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="grid size-8 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink"
                        disabled={busy}
                        onClick={() => toggleNews(post)}
                        title={isHidden ? "Опубликовать" : "Снять с публикации"}
                      >
                        {isHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      </button>
                      <Link
                        href={`/news/${post.slug}`}
                        className="grid size-8 place-items-center text-ink-faint transition-colors hover:text-ink"
                      >
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                      <OwnerElementSwitch kind="news" itemKey={post.id} label={post.title} />
                    </div>
                  </li>
                  </Switchable>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div className="border-y border-line">
          {eventRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-muted">Событий пока нет.</p>
          ) : (
            <ul className="divide-y divide-line">
              {eventRows.map((event) => {
                const meta = KIND[event.kind];
                const Icon = meta.icon;
                const isHidden = archivedEvents.has(event.id);
                return (
                  <Switchable kind="event" itemKey={event.id} key={event.id}>
                  <li className="flex flex-wrap items-center gap-4 py-3.5">
                    <span className="grid size-10 shrink-0 place-items-center border border-line text-ink-muted">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="badge badge-neutral text-[0.55rem]">{meta.label}</span>
                        <span className={cn("badge text-[0.55rem]", isHidden ? "badge-warning" : "badge-positive")}>
                          {isHidden ? "Скрыто" : "На сайте"}
                        </span>
                      </div>
                      <Link
                        href={`/events/${event.slug}`}
                        className="mt-1 block truncate text-[0.8rem] font-medium text-ink transition-opacity hover:opacity-60"
                      >
                        {event.title}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.62rem] text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3 text-ink-faint" aria-hidden="true" />
                          {formatDateShort(event.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3 text-ink-faint" aria-hidden="true" />
                          {event.location}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="grid size-8 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink"
                        disabled={busy}
                        onClick={() => toggleEvent(event)}
                      >
                        {isHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      </button>
                      <Link
                        href={`/events/${event.slug}`}
                        className="grid size-8 place-items-center text-ink-faint transition-colors hover:text-ink"
                      >
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                      <OwnerElementSwitch kind="event" itemKey={event.id} label={event.title} />
                    </div>
                  </li>
                  </Switchable>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
        <span>
          Обновлено <span className="text-ink">{timeAgo(new Date())}</span> · {newsRows.length} новостей и {eventRows.length} событий
        </span>
      </div>

      {error && <DemoNote>{error}</DemoNote>}
      {notice && (
        <DemoNote>
          <span className="inline-flex items-start gap-1.5">
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </span>
        </DemoNote>
      )}
    </div>
  );
}
