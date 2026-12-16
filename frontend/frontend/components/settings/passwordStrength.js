// A quick, friendly estimate for the meter. The server still applies Django's
// password validators (length, common passwords, similarity to the username).
export function passwordStrength(pw, username = "") {
    if (!pw) return { score: 0, label: "" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (pw.length < 8 || (username && pw.toLowerCase().includes(username.toLowerCase()))) score = Math.min(score, 1);
    const level = Math.min(4, Math.max(1, score));
    return { score: level, label: ["", "Weak", "Fair", "Good", "Strong"][level] };
}
