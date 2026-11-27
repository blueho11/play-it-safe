<?php
// BackEnd/auth/login_or_register.php
session_start();
require_once '../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, "Invalid method");
}

$input = json_decode(file_get_contents('php://input'), true);

$user_id    = trim($input['user_id'] ?? '');
$full_name  = trim($input['full_name'] ?? '');
$role       = trim($input['role'] ?? 'student'); 
$major_id   = isset($input['major_id']) ? (int)$input['major_id'] : null;
$level_id   = isset($input['level_id']) ? (int)$input['level_id'] : null;

if (empty($user_id) || empty($full_name)) {
    sendResponse(false, null, "Please fill Name and ID.");
}

try {
    // ==========================================
    // 1. لو داخل كـ أدمن (التحقق بالاسم والـ ID)
    // ==========================================
    if ($role === 'admin') {
        $stmt = $pdo->prepare("SELECT role, full_name FROM users WHERE user_id = :uid");
        $stmt->execute([':uid' => $user_id]);
        $user = $stmt->fetch();

        // يتأكد إنه موجود ودوره أدمن
        if (!$user || $user['role'] !== 'ADMIN') {
            sendResponse(false, null, "You are not registered as an Admin.");
        }
        // يتأكد إن الاسم مطابق للداتابيز
        if (strcasecmp(trim($user['full_name']), $full_name) !== 0) {
            sendResponse(false, null, "Incorrect Admin Name or ID.");
        }

        // لو كله تمام، يدخله
        $_SESSION['user_id'] = $user_id;
        $_SESSION['role'] = 'ADMIN';

        sendResponse(true, [
            "user_id" => $user_id,
            "full_name" => $user['full_name'],
            "role" => 'ADMIN',
            "is_new" => false
        ], "Welcome Admin, " . $user['full_name']);
        exit;
    }

    // ==========================================
    // 2. لو داخل كـ طالب
    // ==========================================
    $stmt = $pdo->prepare("SELECT user_id, full_name, role FROM users WHERE user_id = :uid");
    $stmt->execute([':uid' => $user_id]);
    $user = $stmt->fetch();

    if ($user) {
        // تحديث البيانات
        $pdo->prepare("UPDATE users SET full_name = :name, major_id = :major, level_id = :level WHERE user_id = :uid")
            ->execute([
                ':name' => $full_name, 
                ':major' => $major_id, 
                ':level' => $level_id,
                ':uid' => $user['user_id']
            ]);

        $_SESSION['user_id'] = $user['user_id'];
        $_SESSION['role'] = $user['role'];

        sendResponse(true, [
            "user_id" => $user['user_id'],
            "full_name" => $full_name,
            "role" => $user['role'],
            "is_new" => false
        ], "Welcome back, " . $full_name);

    } else {
        // طالب جديد
        $pdo->prepare("INSERT INTO users (user_id, full_name, role, major_id, level_id) VALUES (:uid, :name, 'STUDENT', :major, :level)")
            ->execute([
                ':uid' => $user_id,
                ':name' => $full_name, 
                ':major' => $major_id, 
                ':level' => $level_id
            ]);
        
        $_SESSION['user_id'] = $user_id;
        $_SESSION['role'] = 'STUDENT';

        sendResponse(true, [
            "user_id" => $user_id,
            "full_name" => $full_name,
            "role" => 'STUDENT',
            "is_new" => true
        ], "Account created successfully!");
    }
} catch (Exception $e) {
    sendResponse(false, null, "Error: " . $e->getMessage());
}
?>