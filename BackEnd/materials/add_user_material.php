<?php
session_start();
require_once '../config/database.php';
$user_id = requireAuth();

$input = json_decode(file_get_contents('php://input'), true);
$material_id = (int)($input['material_id'] ?? 0);

if ($material_id <= 0) {
    sendResponse(false, null, "Invalid material ID.");
}

try {
    $check = $pdo->prepare("SELECT material_id FROM materials WHERE material_id = :mid AND is_active = 1");
    $check->execute([':mid' => $material_id]);
    if (!$check->fetch()) {
        sendResponse(false, null, "Material not found.");
    }

    $pdo->prepare("INSERT OR IGNORE INTO user_materials (user_id, material_id) VALUES (:uid, :mid)")
        ->execute([':uid' => $user_id, ':mid' => $material_id]);

    sendResponse(true, ["material_id" => $material_id], "Material added to your dashboard.");
} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>