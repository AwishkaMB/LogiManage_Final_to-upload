const nodemailer = require('nodemailer');

const createTransporter = () => {
  // If SMTP is not configured but we're in development, allow a fallback
  const missing = !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD;
  if (missing) {
    if (process.env.NODE_ENV === 'development' || process.env.DEV === 'true') {
      // Return a stubbed transporter that logs emails instead of sending
      return {
        sendMail: async (mailOptions) => {
          // Log minimal info to console for developer convenience (no secrets)
          console.log('[DEV EMAIL] from:', mailOptions.from);
          console.log('[DEV EMAIL] to:', mailOptions.to);
          console.log('[DEV EMAIL] subject:', mailOptions.subject);
          // Avoid printing the OTP in production logs; in dev it's useful
          console.log('[DEV EMAIL] text:', mailOptions.text);
          return Promise.resolve({ accepted: [mailOptions.to] });
        }
      };
    }

    throw new Error('SMTP_HOST, SMTP_USER and SMTP_PASSWORD must be set in environment');
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
};

const sendOtpEmail = async ({ to, otp, expiresAt, applicantEmail = null, purpose = 'general' }) => {
  try {
    const transporter = createTransporter();

    const expiresInMinutes = Math.ceil((expiresAt - Date.now()) / (60 * 1000));

    // If an applicantEmail is provided and the OTP is being sent to admin, include context
    let subject = 'Verification code';
    let text = `Verification code: ${otp}. It expires in ${expiresInMinutes} minute(s).`;
    let html = `<p>Verification code: <strong>${otp}</strong>.</p><p>It expires in <strong>${expiresInMinutes} minute(s)</strong>.</p>`;

    if (applicantEmail) {
      subject = `🔐 Signup OTP Request - ${applicantEmail}`;
      text = `New Signup Request!

Applicant Email: ${applicantEmail}
Purpose: ${purpose}
OTP Code: ${otp}
Expires in: ${expiresInMinutes} minute(s)

Please provide this OTP to the applicant to complete their registration.`;
      
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f3f4f6; border-radius: 10px;">
          <div style="background: linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%); padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
            <h2 style="color: white; margin: 0;">🔐 New Signup Request</h2>
          </div>
          <div style="background-color: white; padding: 30px; border-radius: 0 0 10px 10px;">
            <h3 style="color: #1e3a8a; margin-top: 0;">Applicant Details:</h3>
            <div style="background-color: #e0f2fe; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
              <p style="margin: 5px 0; font-size: 16px;"><strong>Email:</strong> <span style="color: #1d4ed8;">${applicantEmail}</span></p>
              <p style="margin: 5px 0; font-size: 16px;"><strong>Purpose:</strong> ${purpose}</p>
            </div>
            
            <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; border: 2px solid #f59e0b;">
              <p style="margin: 0 0 10px 0; font-size: 14px; color: #92400e;">One-Time Password</p>
              <h1 style="margin: 0; font-size: 36px; letter-spacing: 8px; color: #92400e;">${otp}</h1>
            </div>
            
            <div style="background-color: #fee2e2; padding: 15px; border-radius: 8px; border-left: 4px solid #ef4444;">
              <p style="margin: 0; color: #991b1b; font-size: 14px;">⏱️ This OTP expires in <strong>${expiresInMinutes} minute(s)</strong></p>
            </div>
            
            <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">Please provide this OTP to the applicant to complete their registration.</p>
          </div>
          <div style="text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px;">
            <p>LogiManage KDU - Logistics Management System</p>
          </div>
        </div>`;
    }

    const mailOptions = {
      from: process.env.MAIL_FROM || 'no-reply@yourdomain.com',
      to,
      subject,
      text,
      html
    };

    console.log('[EMAIL] Attempting to send email to:', to);
    console.log('[EMAIL] Subject:', subject);
    
    const result = await transporter.sendMail(mailOptions);
    
    console.log('[EMAIL] ✅ Email sent successfully!');
    console.log('[EMAIL] Message ID:', result.messageId);
    
    return result;
  } catch (error) {
    console.error('[EMAIL] ❌ Failed to send email:', error.message);
    console.error('[EMAIL] Full error:', error);
    throw error;
  }
};

module.exports = {
  sendOtpEmail
};
