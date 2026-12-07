import { useOwned } from "@/lib/useOwned";

const INITIAL_PROGRESS = {
  training_sessions: 0,
  games_played: 0,
  stars: 0,
  best_score: 0,
  completed_training: [],
  badges: [],
  last_activity: "",
};

function starsFor(score) {
  if (score >= 90) return 3;
  if (score >= 70) return 2;
  return 1;
}

export function useLearningProgress() {
  const { items, isLoading, update } = useOwned("TrainingProgress", { seed: [INITIAL_PROGRESS] });
  const progress = items[0] ?? null;

  const recordSession = async ({ kind, activity, score }) => {
    if (!progress?.id) throw new Error("تعذّر تحميل سجل التقدم.");
    const trainingSessions = (progress.training_sessions ?? 0) + (kind === "training" ? 1 : 0);
    const gamesPlayed = (progress.games_played ?? 0) + (kind === "game" ? 1 : 0);
    const totalSessions = trainingSessions + gamesPlayed;
    const completed = new Set(progress.completed_training ?? []);
    if (kind === "training") completed.add(activity);
    const badges = new Set(progress.badges ?? []);
    if (totalSessions >= 1) badges.add("first_session");
    if (totalSessions >= 5) badges.add("five_sessions");
    if ((progress.stars ?? 0) + starsFor(score) >= 5) badges.add("five_stars");

    await update(progress.id, {
      ...progress,
      training_sessions: trainingSessions,
      games_played: gamesPlayed,
      stars: (progress.stars ?? 0) + starsFor(score),
      best_score: Math.max(progress.best_score ?? 0, score),
      completed_training: [...completed],
      badges: [...badges],
      last_activity: activity,
    });
  };

  return { progress, isLoading, recordSession };
}
