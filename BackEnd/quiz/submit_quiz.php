<?php
// BackEnd/quiz/submit_quiz.php
// ياخد attempt_id + answers array [{question_id, option_id|null}]
// بيصحح، يحفظ في attempt_answers، ويحدّث exam_attempts

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

$input = json_decode(file_get_contents('php://input'), true);
$attempt_id = (int)($input['attempt_id'] ?? 0);
$answers = $input['answers'] ?? []; // [{question_id, selected_option_id}]

if ($attempt_id <= 0) sendResponse(false, null, "Invalid attempt.");
if (!is_array($answers)) sendResponse(false, null, "Answers must be an array.");

try {
    // 1. تأكد إن الـ attempt بتاع اليوزر ده ومش متسلّم
    $check = $pdo->prepare("
        SELECT attempt_id, user_id, material_id, total_questions, submitted_at
        FROM exam_attempts
        WHERE attempt_id = :aid
    ");
    $check->execute([':aid' => $attempt_id]);
    $attempt = $check->fetch();

    if (!$attempt) sendResponse(false, null, "Attempt not found.");
    if ((int)$attempt['user_id'] !== (int)$user_id) sendResponse(false, null, "Unauthorized.");
    if (!empty($attempt['submitted_at'])) sendResponse(false, null, "Attempt already submitted.");

    $material_id = (int)$attempt['material_id'];

    // 2. جيب الإجابات الصح لكل الأسئلة اللي في المحاولة
    $correctStmt = $pdo->prepare("
        SELECT q.question_id, o.option_id AS correct_option_id
        FROM questions q
        JOIN options o ON o.question_id = q.question_id AND o.is_correct = 1
        WHERE q.material_id = :mid
    ");
    $correctStmt->execute([':mid' => $material_id]);
    $correctMap = [];
    while ($row = $correctStmt->fetch()) {
        $correctMap[(int)$row['question_id']] = (int)$row['correct_option_id'];
    }

    // 3. احسب الصح والغلط
    $correctCount = 0;
    $totalCount = count($answers);

    // امسح أي إجابات قديمة للـ attempt (احتياطي)
    $pdo->prepare("DELETE FROM attempt_answers WHERE attempt_id = :aid")->execute([':aid' => $attempt_id]);

    $insertAns = $pdo->prepare("
        INSERT INTO attempt_answers (attempt_id, question_id, selected_option_id, is_correct)
        VALUES (:aid, :qid, :oid, :ic)
    ");

    foreach ($answers as $ans) {
        $qid = (int)($ans['question_id'] ?? 0);
        $oid = isset($ans['selected_option_id']) && $ans['selected_option_id'] !== null
            ? (int)$ans['selected_option_id']
            : null;

        if ($qid <= 0) continue;

        $isCorrect = 0;
        if ($oid !== null && isset($correctMap[$qid]) && $correctMap[$qid] === $oid) {
            $isCorrect = 1;
            $correctCount++;
        }

        $insertAns->execute([
            ':aid' => $attempt_id,
            ':qid' => $qid,
            ':oid' => $oid,
            ':ic' => $isCorrect
        ]);
    }

    // 4. احسب score (نسبة مئوية)
    $score = $totalCount > 0 ? round(($correctCount / $totalCount) * 100, 2) : 0;

    // 5. حدّث الـ attempt
    $update = $pdo->prepare("
        UPDATE exam_attempts
        SET total_questions = :total,
            correct_answers = :correct,
            score = :score,
            submitted_at = datetime('now')
        WHERE attempt_id = :aid
    ");
    $update->execute([
        ':total' => $totalCount,
        ':correct' => $correctCount,
        ':score' => $score,
        ':aid' => $attempt_id
    ]);

    sendResponse(true, [
        'attempt_id' => $attempt_id,
        'total_questions' => $totalCount,
        'correct_answers' => $correctCount,
        'wrong_answers' => $totalCount - $correctCount,
        'score' => $score
    ], "Quiz submitted successfully.");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>