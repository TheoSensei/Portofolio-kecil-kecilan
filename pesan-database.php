<?php
header('Content-Type: application/json; charset=utf-8');

function respond(int $statusCode, array $body): void
{
    http_response_code($statusCode);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['status' => 'error', 'message' => 'Metode permintaan tidak diizinkan.']);
}

$nama = trim($_POST['nama'] ?? '');
$email = trim($_POST['email'] ?? '');
$pesan = trim($_POST['pesan'] ?? '');

if ($nama === '' || $email === '' || $pesan === '') {
    respond(400, ['status' => 'error', 'message' => 'Semua kolom wajib diisi.']);
}

if (mb_strlen($nama) > 100 || mb_strlen($email) > 100 || mb_strlen($pesan) > 300) {
    respond(400, ['status' => 'error', 'message' => 'Panjang data melebihi batas yang diizinkan.']);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, ['status' => 'error', 'message' => 'Format email tidak valid.']);
}

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $conn = new mysqli('127.0.0.1', 'root', '', 'db_portofolio');
    $conn->set_charset('utf8mb4');

    $stmt = $conn->prepare('INSERT INTO pesan (nama, email, pesan) VALUES (?, ?, ?)');
    $stmt->bind_param('sss', $nama, $email, $pesan);
    $stmt->execute();

    $stmt->close();
    $conn->close();

    respond(200, ['status' => 'sukses', 'message' => 'Pesan berhasil disimpan.']);
} catch (mysqli_sql_exception $error) {
    error_log('Gagal menyimpan pesan kontak: ' . $error->getMessage());
    respond(500, ['status' => 'error', 'message' => 'Pesan gagal disimpan. Pastikan database sudah disiapkan.']);
}
