export const RESET_CONFIRM_WORD = "СБРОС";

export type TournamentResetScope = "bracket" | "matches" | "play";

export const TOURNAMENT_RESET_ACTIONS: {
  scope: TournamentResetScope;
  button: string;
  title: string;
  detail: string;
}[] = [
  {
    scope: "bracket",
    button: "Сбросить сетку",
    title: "Сбросить сетку",
    detail: "Сетка, группы и связанные матчи будут удалены. Заявки и игроки останутся.",
  },
  {
    scope: "matches",
    button: "Сбросить матчи",
    title: "Сбросить матчи",
    detail: "Счета, статусы матчей и продвижение по сетке будут сброшены. Сама сетка останется.",
  },
  {
    scope: "play",
    button: "Сбросить всё кроме игроков",
    title: "Сбросить всё кроме игроков",
    detail:
      "Сетка, матчи, счета, группы, места и статусы проведения будут сброшены. Игроки, заявки и состав турнира останутся.",
  },
];

export function resetConfirmPhraseOk(phrase: string, title: string): boolean {
  const got = phrase.trim();
  if (!got) return false;
  if (got === RESET_CONFIRM_WORD) return true;
  return got === title.trim();
}
