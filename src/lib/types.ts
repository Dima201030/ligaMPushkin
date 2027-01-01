export type CategorySlug =
  | "masters"
  | "challenger"
  | "futures"
  | "rookies"
  | "beginners"
  | "newcomers";

export type TournamentType =
  | "singles"
  | "doubles"
  | "mixed"
  | "final"
  | "cup"
  | "teams";

export type Surface = "hard" | "clay" | "grass" | "carpet";

export type TournamentFormat =
  | "olympic"
  | "round_robin"
  | "groups_playoff"
  | "double_elimination";

export type TournamentStatus =
  | "draft"
  | "registration_soon"
  | "registration_open"
  | "registration_closed"
  | "scheduled"
  | "live"
  | "completed"
  | "cancelled";

export type RegistrationStatus =
  | "pending"
  | "confirmed"
  | "waitlist"
  | "cancelled"
  | "rejected";

export type MatchStatus = "scheduled" | "live" | "completed" | "cancelled" | "walkover" | "bye";

export type UserRole = "player" | "organizer" | "owner" | "superadmin";

export interface Category {
  slug: CategorySlug;
  name: string;
  shortName: string;
  color: string;
  /** Darker tone for badge text when the accent itself is too light. */
  textColor?: string;
  note: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  courts: number;
  surface: Surface;
}

export type ProfileVerificationStatus = "pending" | "approved" | "rejected";

export interface Player {
  id: string;
  slug: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  gender: "male" | "female";
  birthYear: number;
  birthDate?: string;
  city: string;
  category: CategorySlug;
  rating: number;
  points: number;
  wins: number;
  losses: number;
  tournamentsCount: number;
  titlesCount: number;
  bestRank: number;
  trend: number[];
  bio: string;
  favoriteClub?: string;
  playingStyle?: string;
  memberSince: string;
  status: "active" | "blocked" | "archived";
  verificationStatus?: ProfileVerificationStatus;
  phone?: string;
  avatarUrl?: string;
  /** Organizer-created player without login; merge with a registration application later. */
  isPlaceholder?: boolean;
  email?: string;
}

export interface Registration {
  id?: string;
  playerId: string;
  partnerId?: string;
  lookingForPartner?: boolean;
  status: RegistrationStatus;
  seed?: number;
  registeredAt: string;
}

export interface TournamentWinner {
  place: 1 | 2 | 3 | 4;
  playerIds: string[];
}

export interface TournamentImage {
  id: string;
  url: string;
  createdAt: string;
}

export interface TournamentCreator {
  id: string;
  firstName: string;
  lastName: string;
}

export type TeamRubberKind = "singles" | "doubles";

export interface TeamRubberConfig {
  kind: TeamRubberKind;
  label: string;
}

/** Per-tournament regulation for team meetings. */
export interface TeamConfig {
  rosterMin: number;
  rosterMax: number;
  rubbers: TeamRubberConfig[];
  /** 0 = play every mini-match. */
  winTarget: number;
  allowDraw: boolean;
  tiebreak: "games" | "sets" | "none";
  lineupMode: "blind" | "open";
  playerCanPlayMultiple: boolean;
  maxRubbersPerPlayer: number;
  /**
   * Games to win one mini-match set.
   * 0 = full tennis set; N = play to N. Overshooting N is still accepted.
   */
  gameTarget: number;
}

export interface TeamMember {
  playerId: string;
  firstName: string;
  lastName: string;
  slug: string;
  level: CategorySlug;
  rating: number;
  role: "main" | "reserve";
}

export interface Team {
  id: string;
  name: string;
  seed?: number;
  captainId?: string;
  status: "active" | "withdrawn";
  members: TeamMember[];
}

export interface TeamLineupPlayer {
  playerId: string;
  firstName: string;
  lastName: string;
}

export interface TeamRubber {
  id: string;
  position: number;
  kind: TeamRubberKind;
  label: string;
  matchId?: string;
  home: TeamLineupPlayer[];
  away: TeamLineupPlayer[];
  status?: MatchStatus;
  winnerSide?: 1 | 2;
  scoreText?: string;
  scoreSets?: { side1: number; side2: number }[];
  scheduledAt?: string;
  court?: string;
}

export interface TeamTieTeam {
  id: string;
  name: string;
  seed?: number;
}

export interface TeamTie {
  id: string;
  bracketKey: string;
  stage: string;
  roundIndex: number;
  roundLabel: string;
  position: number;
  homeTeam?: TeamTieTeam;
  awayTeam?: TeamTieTeam;
  status: MatchStatus;
  scheduledAt?: string;
  court?: string;
  homePoints: number;
  awayPoints: number;
  winnerTeamId?: string;
  version: number;
  homeLineupPublished: boolean;
  awayLineupPublished: boolean;
  lineupHidden?: boolean;
  rubbers: TeamRubber[];
}

export interface Tournament {
  id: string;
  slug: string;
  /** Organizer club (tenant) — used for API X-Club-Slug, not a UI switcher. */
  clubId?: string;
  clubSlug?: string;
  clubName?: string;
  title: string;
  description: string;
  type: TournamentType;
  category: CategorySlug;
  surface: Surface;
  format: TournamentFormat;
  status: TournamentStatus;
  startsAt: string;
  endsAt?: string;
  registrationOpensAt: string;
  registrationClosesAt: string;
  venue: Venue;
  entryFee: number;
  maxParticipants: number;
  coverUrl?: string;
  regulations: string;
  participants: Registration[];
  /** Occupying seats from API (pending+confirmed). One row = one seat/pair. */
  confirmedCount?: number;
  waitlistCount?: number;
  winners?: TournamentWinner[];
  suggestedPlaces?: TournamentWinner[];
  placesMismatch?: boolean;
  images?: TournamentImage[];
  teamConfig?: TeamConfig;
  season: number;
  isHidden?: boolean;
  createdById?: string;
  createdBy?: TournamentCreator;
}

export interface MatchSidePlayer {
  id: string;
  slug?: string;
  firstName?: string;
  lastName?: string;
  category?: CategorySlug;
}

export interface MatchSide {
  playerIds: string[];
  players?: MatchSidePlayer[];
  seed?: number;
  label?: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  tournamentSlug?: string;
  tournamentTitle: string;
  type: TournamentType;
  stage: string;
  round: string;
  /** API round_index — used by bracket studio DnD. */
  roundIndex?: number;
  /** API stage key (main/group/lower/…). */
  bracketStage?: string;
  /** API bracket_key (e.g. A-GAR1M1) — group letter for groups_playoff. */
  bracketKey?: string;
  /** API position within the round. */
  position?: number;
  scheduledAt: string;
  court?: string;
  status: MatchStatus;
  /** Tournament status, used to hide open-match plaques after the event is finished. */
  tournamentStatus?: string;
  side1: MatchSide;
  side2: MatchSide;
  side1Bye?: boolean;
  side2Bye?: boolean;
  score?: string;
  scoreSets?: { side1: number; side2: number }[];
  winner: 1 | 2 | null;
  isBye?: boolean;
  isDoubles: boolean;
  /** Optimistic concurrency token from the API. */
  version?: number;
}

export interface NewsImage {
  id: string;
  url: string;
  createdAt: string;
}

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string[];
  coverUrl: string;
  images?: NewsImage[];
  publishedAt: string;
  tag: string;
  author: string;
  readingTime: number;
}

export interface ClubEvent {
  id: string;
  slug: string;
  title: string;
  kind: "tournament" | "camp" | "school" | "club";
  description: string;
  startsAt: string;
  location: string;
  coverUrl?: string;
  seatsLeft?: number;
}

export interface RankingEntry {
  position: number;
  previousPosition: number;
  playerId: string;
  points: number;
  rating: number;
  category: CategorySlug;
}

export interface PlayerTitle {
  year: number;
  tournamentTitle: string;
  type: TournamentType;
  place: 1 | 2 | 3 | 4;
}

export interface TournamentDraft {
  title: string;
  description: string;
  type: TournamentType;
  category: CategorySlug;
  surface: Surface;
  format: TournamentFormat;
  startsAt: string;
  registrationClosesAt: string;
  entryFee: number;
  maxParticipants: number;
  venueId: string;
  regulations: string;
  teamConfig?: TeamConfig;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  entity: string;
  createdAt: string;
}
