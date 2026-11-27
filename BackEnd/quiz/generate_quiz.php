<?php
// BackEnd/quiz/generate_quiz.php
// بياخد material_id + عدد الأسئلة + الصعوبة (اختياري)
// بيرجع quiz_id (attempt_id) + قائمة الأسئلة مع اختياراتها (من غير الإجابة الصح)

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

$input = json_decode(file_get_contents('php://input'), true);
$material_id = (int)($input['material_id'] ?? 0);
$count = (int)($input['count'] ?? 5);
$difficulty = $input['difficulty'] ?? null; // easy | medium | hard (اختياري)

if ($material_id <= 0) sendResponse(false, null, "Invalid material.");
if ($count <= 0 || $count > 50) sendResponse(false, null, "Invalid question count.");

try {
    // 1. تأكد إن المادة موجودة ومتاحة
    $checkMat = $pdo->prepare("SELECT material_id FROM materials WHERE material_id = :mid AND is_active = 1");
    $checkMat->execute([':mid' => $material_id]);
    if (!$checkMat->fetch()) sendResponse(false, null, "Material not found.");

    // 2. جيب الأسئلة المعتمدة عشوائي
    $sql = "
        SELECT q.question_id, q.question_text, q.question_type
        FROM questions q
        WHERE q.material_id = :mid AND q.status = 'APPROVED'
        ORDER BY RANDOM()
        LIMIT :limit
    ";
    $stmt = $pdo->prepare($sql);
    $stmt->bindValue(':mid', $material_id, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $count, PDO::PARAM_INT);
    $stmt->execute();
    $questions = $stmt->fetchAll();

    if (empty($questions)) {
        sendResponse(false, null, "No approved questions available for this material.");
    }

    // 3. جيب الاختيارات لكل سؤال (من غير ما نكشف is_correct)
    $questionIds = array_column($questions, 'question_id');
    $placeholders = implode(',', array_fill(0, count($questionIds), '?'));

    $optStmt = $pdo->prepare("
        SELECT option_id, question_id, option_text, option_label
        FROM options
        WHERE question_id IN ($placeholders)
        ORDER BY question_id, display_order
    ");
    $optStmt->execute($questionIds);
    $allOptions = $optStmt->fetchAll();

    $optionsByQuestion = [];
    foreach ($allOptions as $opt) {
        $optionsByQuestion[$opt['question_id']][] = [
            'option_id' => $opt['option_id'],
            'option_text' => $opt['option_text'],
            'option_label' => $opt['option_label']
        ];
    }

    // 4. جهّز الأسئلة للـ response
    $quizQuestions = [];
    foreach ($questions as $q) {
        $quizQuestions[] = [
            'question_id' => $q['question_id'],
            'question_text' => $q['question_text'],
            'question_type' => $q['question_type'],
            'options' => $optionsByQuestion[$q['question_id']] ?? []
        ];
    }

    // 5. اعمل attempt جديد
    $insertAttempt = $pdo->prepare("
        INSERT INTO exam_attempts (user_id, material_id, total_questions, started_at)
        VALUES (:uid, :mid, :total, datetime('now'))
    ");
    $insertAttempt->execute([
        ':uid' => $user_id,
        ':mid' => $material_id,
        ':total' => count($quizQuestions)
    ]);
    $attempt_id = (int)$pdo->lastInsertId();

    sendResponse(true, [
        'attempt_id' => $attempt_id,
        'material_id' => $material_id,
        'total_questions' => count($quizQuestions),
        'questions' => $quizQuestions
    ], "Quiz generated successfully.");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>