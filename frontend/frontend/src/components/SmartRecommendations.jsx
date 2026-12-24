
import {
  Sparkles,
  BookOpen,
  Target,
  RefreshCw,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import "./SmartRecommendations.css";

function SmartRecommendations({ quizzes = [], results = [], onStart }) {
  const completedResults = results.filter(
    (result) => result.status === "completed"
  );

  // Calculate average performance for each quiz
  const quizPerformance = {};

  completedResults.forEach((result) => {
    const key = result.quiz_id
      ? `id-${result.quiz_id}`
      : `title-${result.quiz_title}`;

    if (!quizPerformance[key]) {
      quizPerformance[key] = {
        average: 0,
        attempts: 0,
        total: 0
      };
    }

    quizPerformance[key].total += Number(result.percentage || 0);
    quizPerformance[key].attempts += 1;
  });

  Object.values(quizPerformance).forEach((item) => {
    item.average = Math.round(item.total / item.attempts);
  });

  const getPerformance = (quiz) => {
    const key = `id-${quiz.id}`;

    if (quizPerformance[key]) {
      return quizPerformance[key].average;
    }

    const titleKey = `title-${quiz.title}`;

    return quizPerformance[titleKey]?.average ?? null;
  };

  const weakQuizzes = quizzes
    .map((quiz) => ({
      ...quiz,
      average: getPerformance(quiz)
    }))
    .filter((quiz) => quiz.average !== null && quiz.average < 50)
    .sort((a, b) => a.average - b.average);

  const completedIds = new Set(
    completedResults
      .map((result) => Number(result.quiz_id))
      .filter((id) => id > 0)
  );

  const weakCategories = new Set(
    weakQuizzes.map((quiz) =>
      String(quiz.category || "General").toLowerCase()
    )
  );

  const unattemptedQuizzes = quizzes
    .filter((quiz) => !completedIds.has(Number(quiz.id)))
    .sort((a, b) => {
      const aMatch = weakCategories.has(
        String(a.category || "General").toLowerCase()
      );

      const bMatch = weakCategories.has(
        String(b.category || "General").toLowerCase()
      );

      return Number(bMatch) - Number(aMatch);
    });

  const recommendations = [];

  // First recommend revision of weak quizzes
  weakQuizzes.forEach((quiz) => {
    recommendations.push({
      ...quiz,
      recommendationType: "revision",
      reason: `Your average score is ${quiz.average}%. Practise this quiz again to improve.`
    });
  });

  // Then recommend new quizzes
  unattemptedQuizzes.forEach((quiz) => {
    recommendations.push({
      ...quiz,
      recommendationType: "new",
      reason: weakCategories.has(
        String(quiz.category || "General").toLowerCase()
      )
        ? "Related to a topic where you need more practice."
        : "Try something new and expand your knowledge."
    });
  });

  // If everything has been attempted, suggest revising the weakest quiz
  if (recommendations.length === 0 && quizzes.length > 0) {
    const lowestQuiz = [...quizzes]
      .map((quiz) => ({
        ...quiz,
        average: getPerformance(quiz)
      }))
      .filter((quiz) => quiz.average !== null)
      .sort((a, b) => a.average - b.average)[0];

    if (lowestQuiz) {
      recommendations.push({
        ...lowestQuiz,
        recommendationType: "revision",
        reason: "Revisit your previous quiz attempts to strengthen your knowledge."
      });
    }
  }

  const displayedRecommendations = recommendations.slice(0, 4);

  return (
    <section className="smart-recommendations-section">
      <div className="smart-rec-heading">
        <div>
          <span className="section-eyebrow">PERSONALIZED FOR YOU</span>
          <h2>
            <Sparkles size={23} />
            Smart Study Recommendations
          </h2>
          <p>
            Your next learning steps, based on your quiz performance.
          </p>
        </div>

        <div className="smart-rec-heading-icon">
          <TrendingUp size={25} />
        </div>
      </div>

      {displayedRecommendations.length === 0 ? (
        <div className="smart-rec-empty">
          <Target size={30} />
          <h3>Ready to start learning?</h3>
          <p>
            Complete your first quiz and we'll recommend what to study next.
          </p>
        </div>
      ) : (
        <div className="smart-rec-grid">
          {displayedRecommendations.map((quiz) => (
            <article className="smart-rec-card" key={quiz.id}>
              <div className="smart-rec-card-top">
                <div className="smart-rec-icon">
                  {quiz.recommendationType === "revision" ? (
                    <RefreshCw size={21} />
                  ) : (
                    <BookOpen size={21} />
                  )}
                </div>

                <span
                  className={`smart-rec-tag ${
                    quiz.recommendationType === "revision"
                      ? "revision"
                      : "new"
                  }`}
                >
                  {quiz.recommendationType === "revision"
                    ? "Revise"
                    : "Recommended"}
                </span>
              </div>

              <span className="smart-rec-category">
                {quiz.category || "General"}
              </span>

              <h3>{quiz.title}</h3>

              <p className="smart-rec-reason">{quiz.reason}</p>

              {quiz.average !== null &&
                quiz.average !== undefined && (
                  <div className="smart-rec-score">
                    Previous average: <strong>{quiz.average}%</strong>
                  </div>
                )}

              <button
                className="smart-rec-button"
                onClick={() => onStart(quiz.id)}
              >
                {quiz.recommendationType === "revision"
                  ? "Practise again"
                  : "Start learning"}
                <ArrowRight size={16} />
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default SmartRecommendations;
