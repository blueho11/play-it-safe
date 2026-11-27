<?php
session_start();
require_once '../config/database.php';
$user_id = requireAuth();

try {
    $stmt = $pdo->prepare("SELECT major_id, level_id FROM users WHERE user_id = :uid");
    $stmt->execute([':uid' => $user_id]);
    $user = $stmt->fetch();
    
    $major_id = $user['major_id'];
    $level_id = $user['level_id'];

    // 1. المواد المتاحة (Default + Personal)
    $available_stmt = $pdo->prepare("
        SELECT DISTINCT m.material_id, m.material_name, m.course_code, 
               CASE WHEN m.owner_user_id IS NULL THEN 'default' ELSE 'personal' END as type
        FROM materials m
        LEFT JOIN major_level_materials mlm ON m.material_id = mlm.material_id
        WHERE m.is_active = 1 
        AND (
            (m.owner_user_id IS NULL AND mlm.major_id = :major AND mlm.level_id = :level)
            OR 
            (m.owner_user_id = :uid)
        )
        ORDER BY m.material_name
    ");
    $available_stmt->execute([':major' => $major_id, ':level' => $level_id, ':uid' => $user_id]);
    $available = $available_stmt->fetchAll();

    // 2. مواد اليوزر (اللي اختارها)
    $my_stmt = $pdo->prepare("
        SELECT m.material_id, m.material_name, m.course_code
        FROM user_materials um
        JOIN materials m ON um.material_id = m.material_id
        WHERE um.user_id = :uid
        ORDER BY um.added_at DESC
    ");
    $my_stmt->execute([':uid' => $user_id]);
    $my_subjects = $my_stmt->fetchAll();

    sendResponse(true, [
        "available" => $available,
        "my_subjects" => $my_subjects
    ]);

} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>