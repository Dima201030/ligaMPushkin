import type {
  Category,
  CategorySlug,
  MatchStatus,
  RegistrationStatus,
  Surface,
  TournamentFormat,
  TournamentStatus,
  TournamentType,
} from "@/lib/types";

/** Product brand. The platform is not tied to a single club. */
const productName = process.env.NEXT_PUBLIC_PRODUCT_NAME?.trim() || "OTLA";

export const CLUB = {
  productName,
  name: productName,
  fullName: "Open Tennis League Association",
  leagueName: productName,
  tagline: "Платформа для организации турниров",
  description:
    "Заявки, сетки, расписание, счёт, рейтинг и кабинет организатора — в одном рабочем контуре.",
  telegram: "lliwago",
  telegramUrl: "https://t.me/lliwago",
  season: 2026,
} as const;

export const CATEGORIES: Category[] = [
  { slug: "masters", name: "Masters", shortName: "M", color: "#b02a1f", note: "Высшая категория" },
  { slug: "challenger", name: "Challenger", shortName: "CH", color: "#b0551b", textColor: "#8a3f0c", note: "Сильные игроки, турнирный опыт" },
  { slug: "futures", name: "Futures", shortName: "F", color: "#7d6e0f", textColor: "#5c5108", note: "Уверенная игра и стабильный результат" },
  { slug: "rookies", name: "Rookies", shortName: "R", color: "#25705f", note: "Первый соревновательный опыт" },
  { slug: "beginners", name: "Beginners", shortName: "B", color: "#2f5f92", note: "Начинающие взрослые игроки" },
  {
    slug: "newcomers",
    name: "Newcomers",
    shortName: "N",
    color: "#b7d334",
    textColor: "#5f700c",
    note: "Только знакомятся с турнирами",
  },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(
  CATEGORIES.map((category) => [category.slug, category]),
) as Record<CategorySlug, Category>;

/** Public-site category labels. Organizer cabinet keeps the English ladder names. */
export const PUBLIC_CATEGORY_NAME: Partial<Record<CategorySlug, string>> = {
  masters: "2 категория",
  challenger: "3 категория",
  futures: "4 категория",
  rookies: "5 категория",
};

const PUBLIC_NUMBERED_CATEGORY_SLUGS: CategorySlug[] = [
  "masters",
  "challenger",
  "futures",
  "rookies",
];

/**
 * Visitors see the approved numbers. A stored category without a number keeps
 * its slug so a later beginner or newcomer record is visible instead of renamed.
 */
export function publicCategoryName(slug: CategorySlug | string) {
  return PUBLIC_CATEGORY_NAME[slug as CategorySlug] ?? slug;
}

/** Numbered public categories, plus beginners or newcomers only when live data uses them. */
export function publicCategories(usedSlugs: Iterable<string> = []) {
  const used = new Set(usedSlugs);
  return uniquePublicCategories(
    CATEGORIES.filter(
      (category) =>
        PUBLIC_NUMBERED_CATEGORY_SLUGS.includes(category.slug) || used.has(category.slug),
    ),
  );
}

/** One public filter chip per stored slug and per visible label. */
export function uniquePublicCategories(categories: Category[]) {
  const seenSlug = new Set<string>();
  const seenLabel = new Set<string>();
  const unique: Category[] = [];
  for (const category of categories) {
    const label = publicCategoryName(category.slug);
    if (seenSlug.has(category.slug) || seenLabel.has(label)) continue;
    seenSlug.add(category.slug);
    seenLabel.add(label);
    unique.push(category);
  }
  return unique;
}

/**
 * A title that already names categories keeps that wording on public cards.
 * Combined titles stay 2+3, 3+3 or 4+4. A lone 5 stays 5.
 * Titles without a number keep the mapped stored category.
 */
export function titleCategoryLabel(title: string) {
  const normalized = title.replace(/\s+/g, " ");
  const pair = normalized.match(/(\d+)\s*\+\s*(\d+)/);
  if (pair) return `${pair[1]}+${pair[2]}`;
  const single = normalized.match(/(^|[^\d+])([2-5])\s*категори/i);
  if (single) return single[2];
  return null;
}

export function publicTournamentCategoryLabel(title: string, category: CategorySlug | string) {
  return titleCategoryLabel(title) ?? publicCategoryName(category);
}

export function unnumberedPublicCategories(usedSlugs: Iterable<string>) {
  return [...new Set(usedSlugs)].filter(
    (slug) => slug in CATEGORY_BY_SLUG && !(slug in PUBLIC_CATEGORY_NAME),
  );
}

export const TOURNAMENT_TYPES: { value: TournamentType; label: string; short: string }[] = [
  { value: "singles", label: "Одиночный", short: "1×1" },
  { value: "doubles", label: "Парный", short: "2×2" },
  { value: "mixed", label: "Микст", short: "Микст" },
  { value: "final", label: "Итоговый", short: "Финал" },
  { value: "cup", label: "Кубок", short: "Кубок" },
  { value: "teams", label: "Командный турнир", short: "Команды" },
];

export const TYPE_BY_VALUE = Object.fromEntries(
  TOURNAMENT_TYPES.map((type) => [type.value, type]),
) as Record<TournamentType, (typeof TOURNAMENT_TYPES)[number]>;

export const SURFACES: { value: Surface; label: string }[] = [
  { value: "hard", label: "Хард" },
  { value: "clay", label: "Грунт" },
  { value: "grass", label: "Трава" },
  { value: "carpet", label: "Ковёр" },
];

export const SURFACE_LABEL = Object.fromEntries(
  SURFACES.map((surface) => [surface.value, surface.label]),
) as Record<Surface, string>;

export const FORMATS: { value: TournamentFormat; label: string; description: string }[] = [
  {
    value: "olympic",
    label: "Олимпийская система",
    description: "Плей-офф на выбывание. Проигравший выбывает из турнира.",
  },
  {
    value: "round_robin",
    label: "Круговой",
    description: "Каждый играет с каждым. Победитель определяется по очкам.",
  },
  {
    value: "groups_playoff",
    label: "Группы + плей-офф",
    description: "Групповой этап, затем выход сильнейших в сетку.",
  },
  {
    value: "double_elimination",
    label: "Двойное выбывание",
    description: "После первого поражения игрок переходит в нижнюю сетку.",
  },
];

export const FORMAT_LABEL = Object.fromEntries(
  FORMATS.map((format) => [format.value, format.label]),
) as Record<TournamentFormat, string>;

export const TOURNAMENT_STATUSES: {
  value: TournamentStatus;
  label: string;
  tone: "neutral" | "blue" | "positive" | "negative" | "warning";
}[] = [
  { value: "draft", label: "Черновик", tone: "neutral" },
  { value: "registration_soon", label: "Скоро откроется регистрация", tone: "warning" },
  { value: "registration_open", label: "Регистрация открыта", tone: "positive" },
  { value: "registration_closed", label: "Регистрация закрыта", tone: "neutral" },
  { value: "scheduled", label: "Ожидает проведения", tone: "blue" },
  { value: "live", label: "Идёт соревнование", tone: "negative" },
  { value: "completed", label: "Завершён", tone: "neutral" },
  { value: "cancelled", label: "Отменён", tone: "negative" },
];

export const STATUS_BY_VALUE = Object.fromEntries(
  TOURNAMENT_STATUSES.map((status) => [status.value, status]),
) as Record<TournamentStatus, (typeof TOURNAMENT_STATUSES)[number]>;

export const REGISTRATION_STATUS_LABEL: Record<RegistrationStatus, string> = {
  pending: "На подтверждении",
  confirmed: "Подтверждена",
  waitlist: "Лист ожидания",
  cancelled: "Отменена",
  rejected: "Отклонена",
};

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  scheduled: "Запланирован",
  live: "Идёт",
  completed: "Завершён",
  cancelled: "Отменён",
  walkover: "Техническая победа",
  bye: "Пропуск",
};

/** Hide «Запланирован» / «Идёт» once the tournament itself is finished. */
export function hideFinishedTournamentOpenPlaque(
  matchStatus: string | undefined,
  tournamentStatus?: string | null,
) {
  if (tournamentStatus !== "completed") return false;
  return matchStatus === "scheduled" || matchStatus === "live";
}

export const RATING_RULES = [
  "Очки начисляются за число побед в сетке, её размер, категорию и тип турнира.",
  "В зачёт входят лучшие 10 одиночных и 5 парных результатов за последние 52 недели.",
  "Рейтинг Elo используется для посева, очки — для позиции в таблице.",
  "Техническая победа даёт половину очков и не меняет рейтинг Elo.",
  "Ручная корректировка доступна только владельцу и superadmin с обязательной причиной.",
];

export const PLAYER_ROLE_LABEL = {
  player: "Игрок",
  organizer: "Организатор",
  owner: "Владелец",
  superadmin: "Суперадмин",
} as const;

/** Doubles and mixed are the only types where one registration is a pair. */
export function isPairEntryType(type: TournamentType) {
  return type === "doubles" || type === "mixed";
}

/** Entry fee is stored per person; a pair pays for two players. */
export function entryFeePayers(type: TournamentType) {
  return isPairEntryType(type) ? 2 : 1;
}

export function entryFeeForUnit(entryFee: number, type: TournamentType) {
  return entryFee * entryFeePayers(type);
}

export function entryFeeUnitLabel(type: TournamentType) {
  return type === "teams" ? "за команду" : "с человека";
}

/** Estimated fees collected for confirmed registrations (one row = player or pair). */
export function collectedEntryFees(confirmed: number, entryFee: number, type: TournamentType) {
  return confirmed * entryFeeForUnit(entryFee, type);
}

export function tournamentConfirmedCount(tournament: {
  participants?: { status: string }[];
  confirmedCount?: number;
}) {
  if (tournament.participants && tournament.participants.length > 0) {
    return tournament.participants.filter((item) => item.status === "confirmed").length;
  }
  return tournament.confirmedCount ?? 0;
}

export function tournamentCollectedFees(tournament: {
  entryFee: number;
  type: TournamentType;
  participants?: { status: string }[];
  confirmedCount?: number;
}) {
  return collectedEntryFees(tournamentConfirmedCount(tournament), tournament.entryFee, tournament.type);
}

/** Total collected fees for organizer tournaments whose start date falls in the given year. */
export function tournamentsCollectedFeesForYear(
  tournaments: Array<{
    startsAt: string;
    entryFee: number;
    type: TournamentType;
    participants?: { status: string }[];
    confirmedCount?: number;
  }>,
  year: number,
) {
  return tournaments
    .filter((tournament) => {
      const startsAt = new Date(tournament.startsAt);
      return !Number.isNaN(startsAt.getTime()) && startsAt.getFullYear() === year;
    })
    .reduce((sum, tournament) => sum + tournamentCollectedFees(tournament), 0);
}
