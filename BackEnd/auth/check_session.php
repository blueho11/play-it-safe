<?php
// BackEnd/auth/check_session.php
// يرجّع بيانات اليوزر الحالي لو مسجل دخول، أو 401 لو مش مسجل

session_start();
require_once '../config/database.php';

if (!isset($_SESSION['user_id'])) {
    sendResponse(false, null, "Unauthorized");
}

try {
    $stmt = $pdo->prepare("
        SELECT u.user_id, u.full_name, u.role, u.major_id, u.level_id,
               m.major_name, l.level_name
        FROM users u
        LEFT JOIN majors m ON u.major_id = m.major_id
        LEFT JOIN levels l ON u.level_id = l.level_id
        WHERE u.user_id = :uid
    ");
    $stmt->execute([':uid' => $_SESSION['user_id']]);
    $user = $stmt->fetch();

    if (!$user) {
        session_destroy();
        sendResponse(false, null, "User not found");
    }

    sendResponse(true, $user, "OK");
} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>