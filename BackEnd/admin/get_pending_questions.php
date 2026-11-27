<?php
// BackEnd/admin/get_pending_questions.php
// بيرجع الأسئلة اللي محتاجة مراجعة (status = PENDING)
// ممكن ياخد ?material_id=123 عشان يفلتر

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

if (($_SESSION['role'] ?? '') !== 'ADMIN') {
    sendResponse(false, null, "Admin only.");
}

$material_id = isset($_GET['material_id']) ? (int)$_GET['material_id'] : 0;

try {
    $sql = "
        SELECT q.question_id, q.material_id, q.batch_id,
               q.question_text, q.question_type, q.status, q.created_at,
               m.material_name, m.course_code
        FROM questions q
        JOIN materials m ON q.material_id = m.material_id
        WHERE q.status = 'PENDING'
    ";
    $params = [];
    if ($material_id > 0) {
        $sql .= " AND q.material_id = :mid";
        $params[':mid'] = $material_id;
    }
    $sql .= " ORDER BY q.created_at DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $questions = $stmt->fetchAll();

    if (empty($questions)) {
        sendResponse(true, ['questions' => []], "No pending questions.");
    }

    // هات الاختيارات
    $qids = array_column($questions, 'question_id');
    $placeholders = implode(',', array_fill(0, count($qids), '?'));
    $optStmt = $pdo->prepare("
        SELECT option_id, question_id, option_text, option_label, is_correct
        FROM options
        WHERE question_id IN ($placeholders)
        ORDER BY question_id, display_order
    ");
    $optStmt->execute($qids);
    $allOpts = $optStmt->fetchAll();

    $optsByQ = [];
    foreach ($allOpts as $o) {
        $optsByQ[$o['question_id']][] = $o;
    }

    foreach ($questions as &$q) {
        $q['options'] = $optsByQ[$q['question_id']] ?? [];
    }

    sendResponse(true, ['questions' => $questions], "OK");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>