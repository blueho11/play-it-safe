<?php
// BackEnd/admin/get_materials_for_admin.php
session_start();
require_once '../config/database.php';

if (!isset($_SESSION['user_id'])) {
    sendResponse(false, null, "Unauthorized. Please login.");
}

$major_id = isset($_GET['major_id']) ? (int)$_GET['major_id'] : 0;
$level_id = isset($_GET['level_id']) ? (int)$_GET['level_id'] : 0;

if ($major_id <= 0 || $level_id <= 0) {
    sendResponse(false, null, "Invalid major or level.");
}

try {
    $stmt = $pdo->prepare("
        SELECT m.material_id, m.material_name, m.course_code
        FROM materials m
        JOIN major_level_materials mlm ON m.material_id = mlm.material_id
        WHERE mlm.major_id = :major AND mlm.level_id = :level AND m.is_active = 1
        ORDER BY mlm.display_order, m.material_name
    ");
    $stmt->execute([':major' => $major_id, ':level' => $level_id]);
    $materials = $stmt->fetchAll();

    sendResponse(true, ['materials' => $materials], "OK");

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>