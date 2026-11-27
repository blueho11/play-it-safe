<?php
// BackEnd/admin/extract_ai.php
session_start();
require_once '../config/database.php';

// 1. إلغاء الـ Timeout نهائياً لأن الـ OCR بياخد وقت
set_time_limit(0);
ignore_user_abort(true);

if (($_SESSION['role'] ?? '') !== 'ADMIN') {
    sendResponse(false, null, "Admin only.");
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_FILES['file'])) {
    sendResponse(false, null, "No file uploaded.");
}

$file = $_FILES['file'];
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['jpg', 'jpeg', 'png', 'pdf'];
if (!in_array($ext, $allowed)) {
    sendResponse(false, null, "Invalid file type. Only JPG, PNG, PDF allowed.");
}

// 2. حفظ الملف في فولدر storage/uploads
$uploadDir = __DIR__ . '/../../storage/uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$fileName = uniqid('ai_') . '.' . $ext;
$filePath = $uploadDir . $fileName;

if (!move_uploaded_file($file['tmp_name'], $filePath)) {
    sendResponse(false, null, "Failed to save file.");
}

$lang = isset($_POST['lang']) && in_array($_POST['lang'], ['en', 'ar']) ? $_POST['lang'] : 'auto';
$aiDir = realpath(__DIR__ . '/../../AI/paly_it_save/ai_pipeline');

if (!$aiDir) {
    sendResponse(false, null, "AI directory not found at: " . __DIR__ . '/../../AI/paly_it_save/ai_pipeline');
}

$absoluteFilePath = realpath($filePath);
$venvPython = $aiDir . DIRECTORY_SEPARATOR . 'venv' . DIRECTORY_SEPARATOR . 'Scripts' . DIRECTORY_SEPARATOR . 'python.exe';
$pythonPath = file_exists($venvPython) ? $venvPython : 'python'; 

$cmd = "cd /d " . escapeshellarg($aiDir) . " && " . escapeshellarg($pythonPath) . " -m src.pipeline " . escapeshellarg($absoluteFilePath) . " " . $lang . " 2>&1";
exec($cmd, $output, $return_var);

// 3. مسار الـ JSON الناتج
$generatedFile = $aiDir . DIRECTORY_SEPARATOR . 'output' . DIRECTORY_SEPARATOR . pathinfo($filePath, PATHINFO_FILENAME) . '.json';

if (!file_exists($generatedFile)) {
    $debugMsg = "AI failed to generate JSON. Python Output:\n" . implode("\n", $output);
    sendResponse(false, null, $debugMsg);
}

$jsonContent = file_get_contents($generatedFile);
$data = json_decode($jsonContent, true);

// الحذف التلقائي (شغال)
@unlink($generatedFile);
@unlink($filePath);

if (isset($data['status']) && $data['status'] === 'failed') {
    $errs = isset($data['errors']) ? json_encode($data['errors']) : 'Unknown error';
    sendResponse(false, null, "AI Extraction failed: " . $errs);
}

if (empty($data['questions'])) {
    sendResponse(false, null, "The AI ran successfully but found 0 questions in this image.");
}

// 4. إرجاع الأسئلة
sendResponse(true, [
    'questions' => $data['questions'],
    'file_name' => $file['name']
], "File processed successfully.");
?>