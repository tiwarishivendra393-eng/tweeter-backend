import "dotenv/config";
import { sendOtpEmail, isEmailConfigured } from "../utils/sendEmail.js";

const to = process.argv[2] || process.env.SMTP_USER;

if (!isEmailConfigured()) {
  console.error(
    "Email not configured.\n\n" +
      "1. Open https://myaccount.google.com/apppasswords\n" +
      "2. Create an App Password for Mail\n" +
      "3. Put it in backend/.env:\n" +
      "   SMTP_USER=your@gmail.com\n" +
      "   SMTP_PASS=xxxx xxxx xxxx xxxx\n" +
      "4. Restart the server and run: npm run test:email"
  );
  process.exit(1);
}

if (!to) {
  console.error("Usage: node src/scripts/testEmail.js you@gmail.com");
  process.exit(1);
}

try {
  await sendOtpEmail(to, "123456");
  console.log(`Test email sent to ${to}. Check inbox and Spam.`);
  process.exit(0);
} catch (err) {
  console.error("Send failed:", err.message);
  process.exit(1);
}
