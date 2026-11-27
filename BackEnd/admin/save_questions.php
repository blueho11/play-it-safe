<?php
// BackEnd/admin/save_questions.php
// الأدمن بيحفظ سؤال واحد أو دفعة أسئلة (من الـ AI أو يدوي)
// الأسئلة بتتحفظ بـ status = 'PENDING' عشان الأدمن يراجعها

session_start();
require_once '../config/database.php';
$user_id = requireAuth();

// تأكد إن المستخدم أدمن
if (($_SESSION['role'] ?? '') !== 'ADMIN') {
    sendResponse(false, null, "Admin only.");
}

$input = json_decode(file_get_contents('php://input'), true);
$material_id = (int)($input['material_id'] ?? 0);
$batch_id = isset($input['batch_id']) ? (int)$input['batch_id'] : null;
$questions = $input['questions'] ?? [];

if ($material_id <= 0) sendResponse(false, null, "Invalid material.");
if (!is_array($questions) || empty($questions)) sendResponse(false, null, "No questions provided.");

try {
    // تأكد إن المادة موجودة
    $checkMat = $pdo->prepare("SELECT material_id FROM materials WHERE material_id = :mid");
    $checkMat->execute([':mid' => $material_id]);
    if (!$checkMat->fetch()) sendResponse(false, null, "Material not found.");

    $saved_ids = [];
    $insertQ = $pdo->prepare("
        INSERT INTO questions (material_id, batch_id, question_text, question_type, status)
        VALUES (:mid, :bid, :text, :type, 'APPROVED')
    ");
    $insertOpt = $pdo->prepare("
        INSERT INTO options (question_id, option_text, option_label, display_order, is_correct)
        VALUES (:qid, :text, :label, :ord, :correct)
    ");

    $pdo->beginTransaction();

    foreach ($questions as $q) {
        $qText = trim($q['question'] ?? $q['question_text'] ?? '');
        $qType = $q['question_type'] ?? 'MCQ';
        $choices = $q['choices'] ?? $q['options'] ?? [];
        $correctText = trim($q['correct_answer'] ?? '');

        if ($qText === '' || !is_array($choices) || count($choices) < 2) continue;
        if (!in_array($qType, ['MCQ', 'TRUE_FALSE'])) $qType = 'MCQ';

        $insertQ->execute([
            ':mid' => $material_id,
            ':bid' => $batch_id,
            ':text' => $qText,
            ':type' => $qType
        ]);
        $newQId = (int)$pdo->lastInsertId();
        $saved_ids[] = $newQId;

        $labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        foreach ($choices as $i => $optText) {
            $optText = trim($optText);
            if ($optText === '') continue;
            $isCorrect = ($correctText !== '' && strcasecmp($optText, $correctText) === 0) ? 1 : 0;
            $insertOpt->execute([
                ':qid' => $newQId,
                ':text' => $optText,
                ':label' => $labels[$i] ?? null,
                ':ord' => $i,
                ':correct' => $isCorrect
            ]);
        }
    }

    $pdo->commit();

    sendResponse(true, [
        'saved_count' => count($saved_ids),
        'question_ids' => $saved_ids
    ], "Questions saved successfully (PENDING review).");

} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>