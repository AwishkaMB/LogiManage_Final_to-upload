require('dotenv').config();
const { sendOtpEmail } = require('./utils/email');

async function testEmail() {
  console.log('Testing email configuration...');
  console.log('SMTP_HOST:', process.env.SMTP_HOST);
  console.log('SMTP_USER:', process.env.SMTP_USER);
  console.log('SMTP_PASSWORD:', process.env.SMTP_PASSWORD ? '***configured***' : 'NOT SET');
  console.log('ADMIN_EMAIL:', process.env.ADMIN_EMAIL);
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('---');

  try {
    const testOtp = '123456';
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    
    await sendOtpEmail({
      to: process.env.ADMIN_EMAIL || 'kkgamb215@gmail.com',
      otp: testOtp,
      expiresAt: expiresAt,
      applicantEmail: 'test@example.com',
      purpose: 'signup test'
    });

    console.log('✅ Email sent successfully!');
    console.log('Check your inbox at:', process.env.ADMIN_EMAIL);
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
  }
}

testEmail();