"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import type { NewsImage } from "@/lib/types";
import { COVER_LIMITS, validateCoverFile } from "@/lib/club-limits";
import { CONTENT_LIMITS, validateNewsFields } from "@/lib/tournament-limits";
import {
  deleteNewsCover,
  deleteNewsImage,
  updateNews,
  uploadNewsCover,
  uploadNewsImage,
} from "@/lib/api/organizer-content";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";

const MAX_IMAGES = 12;

export interface EditableNews {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  tag: string;
  author: string;
  status: string;
  coverUrl: string;
  images: NewsImage[];
}

const STATUS_OPTIONS = [
  { value: "published", label: "Опубликовано" },
  { value: "draft", label: "Черновик" },
  { value: "archived", label: "Снято с публикации" },
] as const;

function paragraphsOf(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function PublicationEditor({
  post,
  onClose,
  onSaved,
}: {
  post: EditableNews;
  onClose: () => void;
  onSaved: (message: string, saved?: EditableNews) => void;
}) {
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(post.title);
  const [author, setAuthor] = useState(post.author);
  const [tag, setTag] = useState(post.tag);
  const [status, setStatus] = useState(post.status);
  const [excerpt, setExcerpt] = useState(post.excerpt);
  const [body, setBody] = useState(post.body.join("\n\n"));

  const [cover, setCover] = useState(post.coverUrl);
  const [images, setImages] = useState<NewsImage[]>(post.images);

  const [busy, setBusy] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [removingImage, setRemovingImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const fieldErrors = validateNewsFields({ title, excerpt, body });
    const first = Object.values(fieldErrors)[0];
    if (first) {
      setError(first);
      return;
    }
    setBusy(true);
    const result = await updateNews(post.id, {
      title: title.trim(),
      excerpt: excerpt.trim(),
      body: paragraphsOf(body),
      tag: tag.trim(),
      authorName: author.trim(),
      status: status as "draft" | "published" | "archived",
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved(`Публикация «${result.news.title}» сохранена.`, {
      id: result.news.id,
      slug: result.news.slug,
      title: result.news.title,
      excerpt: result.news.excerpt,
      body: result.news.body,
      tag: result.news.tag,
      author: result.news.author,
      status,
      coverUrl: cover,
      images,
    });
  }

  async function changeCover(files: FileList | null) {
    const file = files?.[0];
    if (!file || coverBusy) return;
    setError(null);
    setNotice(null);
    const localError = validateCoverFile(file);
    if (localError) {
      setError(localError);
      if (coverInput.current) coverInput.current.value = "";
      return;
    }
    setCoverBusy(true);
    const result = await uploadNewsCover(post.id, file);
    if (result.ok) {
      setCover(result.coverUrl);
      setNotice("Обложка обновлена.");
    } else {
      setError(result.error);
    }
    setCoverBusy(false);
    if (coverInput.current) coverInput.current.value = "";
  }

  async function removeCover() {
    if (coverBusy) return;
    setCoverBusy(true);
    setError(null);
    setNotice(null);
    const result = await deleteNewsCover(post.id);
    if (result.ok) {
      setCover("");
      setNotice("Обложка удалена.");
    } else {
      setError(result.error);
    }
    setCoverBusy(false);
  }

  async function addImages(files: FileList | null) {
    if (!files?.length || galleryBusy) return;
    setError(null);
    setNotice(null);
    setGalleryBusy(true);
    const uploaded: NewsImage[] = [];
    let failed: string | null = null;
    for (const file of Array.from(files)) {
      if (images.length + uploaded.length >= MAX_IMAGES) {
        failed = `У публикации может быть не больше ${MAX_IMAGES} фотографий`;
        break;
      }
      const localError = validateCoverFile(file);
      if (localError) {
        failed = localError;
        break;
      }
      const result = await uploadNewsImage(post.id, file);
      if (result.ok) uploaded.push(result.image);
      else {
        failed = result.error;
        break;
      }
    }
    if (uploaded.length) {
      setImages((prev) => [...prev, ...uploaded]);
      setNotice(
        uploaded.length === 1
          ? "Фотография добавлена."
          : `Добавлено фотографий: ${uploaded.length}.`,
      );
    }
    if (failed) setError(failed);
    setGalleryBusy(false);
    if (galleryInput.current) galleryInput.current.value = "";
  }

  async function removeImage(image: NewsImage) {
    if (removingImage) return;
    setRemovingImage(image.id);
    setError(null);
    setNotice(null);
    const result = await deleteNewsImage(post.id, image.id);
    if (result.ok) {
      setImages((prev) => prev.filter((item) => item.id !== image.id));
      setNotice("Фотография удалена.");
    } else {
      setError(result.error);
    }
    setRemovingImage(null);
  }

  return (
    <form onSubmit={save} className="space-y-5 border-y border-line py-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-muted">Редактирование публикации</p>
          <h2 className="mt-1 text-lg font-medium">{post.title}</h2>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Закрыть редактор">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="field-label">Заголовок</span>
          <input
            className="field"
            value={title}
            maxLength={CONTENT_LIMITS.titleMax}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Автор</span>
          <input
            className="field"
            value={author}
            maxLength={80}
            placeholder="Кто опубликовал"
            onChange={(event) => setAuthor(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="field-label">Рубрика</span>
          <input
            className="field"
            value={tag}
            maxLength={40}
            placeholder="OTLA"
            onChange={(event) => setTag(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="field-label">Статус</span>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value)}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="field-label">Лид</span>
          <input
            className="field"
            value={excerpt}
            maxLength={CONTENT_LIMITS.excerptMax}
            onChange={(event) => setExcerpt(event.target.value)}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="field-label">Текст (абзацы через пустую строку)</span>
          <textarea
            className="field min-h-[160px]"
            value={body}
            maxLength={CONTENT_LIMITS.newsBodyMax}
            onChange={(event) => setBody(event.target.value)}
          />
          <span className="mt-1 block text-[0.62rem] tabular-nums text-ink-faint">
            {body.trim().length}/{CONTENT_LIMITS.newsBodyMax}
          </span>
        </label>
      </div>

      <div>
        <p className="field-label">Обложка</p>
        <div className="relative max-w-[24rem] overflow-hidden border border-line bg-canvas-soft">
          {cover ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" className="block h-auto w-full object-contain" />
              <button
                type="button"
                onClick={removeCover}
                disabled={coverBusy}
                className="mt-2 grid size-8 place-items-center border border-line text-ink transition-colors hover:bg-negative hover:text-white disabled:opacity-50"
                aria-label="Удалить обложку"
              >
                {coverBusy ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </>
          ) : (
            <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2 court-pattern-static text-ink-muted">
              <ImagePlus className="size-5" aria-hidden="true" />
              <span className="text-[0.62rem] uppercase tracking-[0.12em]">Нет обложки</span>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => coverInput.current?.click()}
            disabled={coverBusy}
            className="btn btn-secondary btn-sm"
          >
            {coverBusy ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-3.5" aria-hidden="true" />
            )}
            {cover ? "Заменить обложку" : "Загрузить обложку"}
          </button>
        </div>
        <input
          ref={coverInput}
          type="file"
          accept={COVER_LIMITS.accept}
          className="sr-only"
          onChange={(event) => changeCover(event.target.files)}
        />
        <p className="mt-2 text-[0.62rem] leading-relaxed text-ink-muted">
          Главное фото публикации. JPEG, PNG или WebP, до 5 МБ.
        </p>
      </div>

      <div>
        <p className="field-label">Фотографии публикации</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => (
            <Switchable kind="news_image" itemKey={image.id} key={image.id}>
            <div className="group relative overflow-hidden border border-line bg-canvas-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" loading="lazy" className="block h-auto w-full object-contain" />
              <button
                type="button"
                onClick={() => removeImage(image)}
                disabled={removingImage === image.id}
                className="mt-1 grid size-7 place-items-center border border-line text-ink transition-colors hover:bg-negative hover:text-white disabled:opacity-50"
                aria-label="Удалить фотографию"
              >
                {removingImage === image.id ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-3.5" aria-hidden="true" />
                )}
              </button>
              <OwnerElementSwitch kind="news_image" itemKey={image.id} label="Фото новости" />
            </div>
            </Switchable>
          ))}
          {images.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              disabled={galleryBusy}
              className="flex aspect-square flex-col items-center justify-center gap-2 border border-dashed border-line-strong bg-canvas-soft text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-60"
            >
              {galleryBusy ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-5" aria-hidden="true" />
              )}
              <span className="text-[0.62rem] uppercase tracking-[0.12em]">
                {galleryBusy ? "Загрузка" : "Добавить"}
              </span>
            </button>
          )}
        </div>
        <input
          ref={galleryInput}
          type="file"
          accept={COVER_LIMITS.accept}
          multiple
          className="sr-only"
          onChange={(event) => addImages(event.target.files)}
        />
        <p className="mt-2 text-[0.62rem] leading-relaxed text-ink-muted">
          Дополнительные фотографии на странице публикации. {images.length} из {MAX_IMAGES}.
        </p>
      </div>

      {error && (
        <p role="alert" className="border border-negative/40 px-3 py-2 text-[0.7rem] text-negative">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="border border-accent-line bg-accent-soft px-3 py-2 text-[0.7rem] text-accent-strong">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}
