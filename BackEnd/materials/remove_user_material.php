<?php
session_start();
require_once '../config/database.php';
$user_id = requireAuth();

$input = json_decode(file_get_contents('php://input'), true);
$material_id = (int)($input['material_id'] ?? 0);

if (!$material_id) sendResponse(false, null, "Invalid material.");

try {
    $pdo->prepare("DELETE FROM user_materials WHERE user_id = :uid AND material_id = :mid")
        ->execute([':uid' => $user_id, ':mid' => $material_id]);

    sendResponse(true, null, "Removed.");
} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>