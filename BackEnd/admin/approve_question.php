<?php
// BackEnd/admin/approve_question.php
// الأدمن يوافق على سؤال (status: PENDING → APPROVED)

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

if (($_SESSION['role'] ?? '') !== 'ADMIN') {
    sendResponse(false, null, "Admin only.");
}

$input = json_decode(file_get_contents('php://input'), true);
$question_id = (int)($input['question_id'] ?? 0);

if ($question_id <= 0) sendResponse(false, null, "Invalid question.");

try {
    $stmt = $pdo->prepare("
        UPDATE questions
        SET status = 'APPROVED',
            approved_by = :uid,
            approved_at = datetime('now')
        WHERE question_id = :qid
    ");
    $stmt->execute([':uid' => $user_id, ':qid' => $question_id]);

    if ($stmt->rowCount() === 0) {
        sendResponse(false, null, "Question not found.");
    }

    sendResponse(true, ['question_id' => $question_id], "Question approved.");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>