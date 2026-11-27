<?php
// BackEnd/results/get_results.php
// بيرجع سجل نتائج اليوزر (كل الـ attempts المسلّمة)
// ممكن ياخد ?attempt_id=123 عشان يرجع تفاصيل attempt معين

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

$attempt_id = isset($_GET['attempt_id']) ? (int)$_GET['attempt_id'] : 0;

try {
    // === 1. لو طلب attempt معين ===
    if ($attempt_id > 0) {
        $stmt = $pdo->prepare("
            SELECT ea.attempt_id, ea.user_id, ea.material_id,
                   m.material_name, m.course_code,
                   ea.total_questions, ea.correct_answers, ea.score,
                   ea.started_at, ea.submitted_at
            FROM exam_attempts ea
            JOIN materials m ON ea.material_id = m.material_id
            WHERE ea.attempt_id = :aid AND ea.user_id = :uid
        ");
        $stmt->execute([':aid' => $attempt_id, ':uid' => $user_id]);
        $attempt = $stmt->fetch();

        if (!$attempt) sendResponse(false, null, "Attempt not found.");

        // هات تفاصيل الإجابات
        $ansStmt = $pdo->prepare("
            SELECT aa.question_id, aa.selected_option_id, aa.is_correct,
                   q.question_text,
                   o.option_text AS selected_text
            FROM attempt_answers aa
            JOIN questions q ON aa.question_id = q.question_id
            LEFT JOIN options o ON aa.selected_option_id = o.option_id
            WHERE aa.attempt_id = :aid
            ORDER BY aa.answer_id
        ");
        $ansStmt->execute([':aid' => $attempt_id]);
        $attempt['answers'] = $ansStmt->fetchAll();

        sendResponse(true, $attempt, "OK");
    }

    // === 2. لو طلب السجل كله ===
    $stmt = $pdo->prepare("
        SELECT ea.attempt_id, ea.material_id,
               m.material_name, m.course_code,
               ea.total_questions, ea.correct_answers, ea.score,
               ea.started_at, ea.submitted_at
        FROM exam_attempts ea
        JOIN materials m ON ea.material_id = m.material_id
        WHERE ea.user_id = :uid AND ea.submitted_at IS NOT NULL
        ORDER BY ea.submitted_at DESC
    ");
    $stmt->execute([':uid' => $user_id]);
    $attempts = $stmt->fetchAll();

    // إحصائيات سريعة
    $total_attempts = count($attempts);
    $avg_score = 0;
    if ($total_attempts > 0) {
        $sum = 0;
        foreach ($attempts as $a) $sum += (float)$a['score'];
        $avg_score = round($sum / $total_attempts, 2);
    }

    sendResponse(true, [
        'attempts' => $attempts,
        'stats' => [
            'total_attempts' => $total_attempts,
            'average_score' => $avg_score
        ]
    ], "OK");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>