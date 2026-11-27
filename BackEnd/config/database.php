<?php
// BackEnd/config/database.php

// مسار الداتابيز
$db_path = __DIR__ . '/../../Database/play_it_safe.db';

try {
    $pdo = new PDO("sqlite:" . $db_path);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    // تفعيل المفاتيح الأجنبية
    $pdo->exec("PRAGMA foreign_keys = ON;");

    // ⭐ حل مشكلة "database is locked"
    // خلي SQLite يستنى لحد 5 ثواني لو القاعدة مقفولة بدل ما يرمي خطأ فوراً
    $pdo->exec("PRAGMA busy_timeout = 5000;");

    // ⭐ WAL mode: يسمح بالقراءة والكتابة في نفس الوقت
    // ده بيقلل فرص القفل بشكل كبير
    $pdo->exec("PRAGMA journal_mode = WAL;");

    // مزامنة أخف (أسرع شوية وأقل كتابة على القرص)
    $pdo->exec("PRAGMA synchronous = NORMAL;");

} catch (PDOException $e) {
    die(json_encode(["success" => false, "message" => "DB Error: " . $e->getMessage()]));
}

function sendResponse($success, $data = null, $message = "") {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(["success" => $success, "data" => $data, "message" => $message]);
    exit;
}

function requireAuth() {
    if (session_status() === PHP_SESSION_NONE) session_start();
    if (!isset($_SESSION['user_id'])) {
        sendResponse(false, null, "Unauthorized. Please login.");
    }
    return $_SESSION['user_id'];
}
?>